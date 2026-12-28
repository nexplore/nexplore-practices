import { ChangeDetectionStrategy, Component, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import { injectLabel } from '../labels/labels';
import { feedbackWebp } from './capture';
import { PuiFeedbackController } from './controller';

@Component({
    selector: 'pui-feedback-screenshot',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-feedback-screenshot' },
    template: `
        <canvas
            #canvas
            tabindex="0"
            role="img"
            [attr.aria-label]="label('Practices.Feedback_blackoutHint')"
            (pointerdown)="start($event)"
            (pointermove)="move($event)"
            (pointerup)="move($event); origin = undefined"
            (pointercancel)="origin = undefined"
            (keydown)="key($event)"
        ></canvas>
        @if (editable()) {
            <small>{{ label('Practices.Feedback_blackoutHint') }}</small>
            @if (boxes().length) {
                <button type="button" (click)="undo()">{{ label('Practices.Feedback_undo') }}</button>
            }
            <label
                ><input
                    type="checkbox"
                    [checked]="controller.screenshotConsent()"
                    (change)="controller.screenshotConsent.set(!controller.screenshotConsent())"
                />
                {{ label('Practices.Feedback_attach') }}</label
            >
        }
    `,
})
export class PuiFeedbackScreenshotComponent {
    readonly label = injectLabel();
    readonly controller = inject(PuiFeedbackController);
    readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
    readonly boxes = signal<DOMRect[]>([]);
    origin?: { left: number; top: number };
    private bitmap?: ImageBitmap;
    editable() {
        return this.controller.editing();
    }
    constructor() {
        effect((cleanup) => {
            const blob = this.controller.screenshot();
            if (!blob) return;
            let active = true;
            cleanup(() => {
                active = false;
                this.bitmap?.close();
            });
            void createImageBitmap(blob)
                .then((bitmap) => {
                    if (!active) {
                        bitmap.close();
                        return;
                    }
                    this.bitmap = bitmap;
                    const canvas = this.canvas().nativeElement;
                    canvas.width = bitmap.width;
                    canvas.height = bitmap.height;
                    this.boxes.set([]);
                    this.draw();
                })
                .catch(() => {
                    if (active) {
                        this.controller.screenshot.set(null);
                        this.controller.unavailable.set(true);
                    }
                });
        });
    }
    private draw() {
        const context = this.canvas().nativeElement.getContext('2d');
        if (!context || !this.bitmap) return;
        context.clearRect(0, 0, this.bitmap.width, this.bitmap.height);
        context.drawImage(this.bitmap, 0, 0);
        for (const box of this.boxes()) context.fillRect(box.x, box.y, box.width, box.height);
    }
    private point(event: PointerEvent) {
        const canvas = this.canvas().nativeElement;
        const bounds = canvas.getBoundingClientRect();
        return {
            left: Math.round(((event.clientX - bounds.left) * canvas.width) / bounds.width),
            top: Math.round(((event.clientY - bounds.top) * canvas.height) / bounds.height),
        };
    }
    start(event: PointerEvent) {
        if (!this.editable()) return;
        this.canvas().nativeElement.setPointerCapture(event.pointerId);
        this.origin = this.point(event);
        this.boxes.update((items) => [...items, new DOMRect()]);
    }
    move(event: PointerEvent) {
        if (!this.origin || !this.editable()) return;
        const { left, top } = this.point(event);
        const box = new DOMRect(this.origin.left, this.origin.top, left - this.origin.left, top - this.origin.top);
        this.boxes.update((items) => [...items.slice(0, -1), box]);
        this.draw();
    }
    key(event: KeyboardEvent) {
        if (!this.editable() || event.isComposing) return;
        if (event.key === 'Enter') {
            event.preventDefault();
            this.snap();
            return;
        }
        const box = this.boxes()[this.boxes().length - 1];
        if (!box || !event.key.startsWith('Arrow')) return;
        event.preventDefault();
        const horizontal = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
        const vertical = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
        if (event.shiftKey) {
            box.width += horizontal * 4;
            box.height += vertical * 4;
        } else {
            box.x += horizontal * 4;
            box.y += vertical * 4;
        }
        this.boxes.update((items) => [...items]);
        this.draw();
    }
    snap() {
        const { width, height } = this.canvas().nativeElement;
        this.boxes.update((items) => [...items, new DOMRect(0, 0, width, height)]);
        this.draw();
        this.canvas().nativeElement.focus();
    }
    undo() {
        this.boxes.update((items) => items.slice(0, -1));
        this.draw();
    }
    async apply() {
        if (!this.boxes().length) return this.controller.screenshot();
        return feedbackWebp(this.canvas().nativeElement);
    }
}

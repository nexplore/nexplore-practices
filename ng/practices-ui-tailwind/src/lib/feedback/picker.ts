import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { injectLabel } from '../labels/labels';
import { PuiFeedbackController } from './controller';
import { describeFeedbackElement } from './sources';

function available(element: Element) {
    return !element.closest('[data-feedback-ui],script,style,[hidden]') && element.getBoundingClientRect().width > 0;
}
export function feedbackAtPoint(left: number, top: number) {
    return document.elementsFromPoint(left, top).find(available);
}
@Component({
    selector: 'pui-feedback-picker',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'pui-feedback-picker',
        'data-feedback-ui': '',
        '(pointerdown)': 'start($event)',
        '(pointermove)': 'move($event)',
        '(pointerup)': 'end($event)',
        '(pointercancel)': 'controller.choose()',
    },
    template: `
        <div
            [style.left.px]="rect()?.left"
            [style.top.px]="rect()?.top"
            [style.width.px]="rect()?.width"
            [style.height.px]="rect()?.height"
        ></div>
        <p role="status">{{ label('Practices.Feedback_pickHint') }} {{ description() }}</p>
    `,
})
export class PuiFeedbackPickerComponent {
    readonly label = injectLabel();
    readonly controller = inject(PuiFeedbackController);
    readonly rect = signal<DOMRect | undefined>(undefined);
    readonly description = signal('');
    private current: Element = document.body;
    private origin?: PointerEvent;
    constructor() {
        const listener = (event: KeyboardEvent) => this.key(event);
        document.addEventListener('keydown', listener, true);
        inject(DestroyRef).onDestroy(() => document.removeEventListener('keydown', listener, true));
    }
    private focusBox(element?: Element) {
        if (!element) return;
        this.current = element;
        this.rect.set(element.getBoundingClientRect());
        const { tag, name } = describeFeedbackElement(element);
        this.description.set(this.controller.redact(`${tag} ${name}`));
    }
    key(event: KeyboardEvent) {
        if (event.isComposing || this.controller.phase() !== 'picking') return;
        const siblings = Array.from(this.current.parentElement?.children ?? []).filter(available);
        const index = siblings.indexOf(this.current);
        switch (event.key) {
            case 'Escape':
                this.controller.choose();
                break;
            case 'Enter':
                this.controller.choose(this.current);
                break;
            case 'ArrowUp':
                this.focusBox(this.current.parentElement?.closest('body') ? this.current.parentElement : undefined);
                break;
            case 'ArrowDown':
                this.focusBox(Array.from(this.current.children).find(available));
                break;
            case 'ArrowLeft':
                this.focusBox(siblings[index - 1]);
                break;
            case 'ArrowRight':
                this.focusBox(siblings[index + 1]);
                break;
            default:
                return;
        }
        event.preventDefault();
        event.stopImmediatePropagation();
    }
    start(event: PointerEvent) {
        event.preventDefault();
        this.origin = event;
        (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
        this.move(event);
    }
    move(event: PointerEvent) {
        const start = this.origin;
        if (start && Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) > 5) {
            this.rect.set(
                new DOMRect(
                    Math.min(start.clientX, event.clientX),
                    Math.min(start.clientY, event.clientY),
                    Math.abs(event.clientX - start.clientX),
                    Math.abs(event.clientY - start.clientY),
                ),
            );
        } else this.focusBox(feedbackAtPoint(event.clientX, event.clientY));
    }
    end(event: PointerEvent) {
        const start = this.origin;
        if (!start) return;
        this.move(event);
        if (Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) > 5)
            this.controller.choose(this.rect());
        else this.controller.choose(this.current, event);
    }
}

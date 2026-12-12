import {
    afterRenderEffect,
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    input,
    model,
    viewChild,
} from '@angular/core';
import { injectLabel } from '../labels/labels';
import { PuiIconComponent } from '../icons/icon.component';
@Component({
    selector: 'pui-sheet',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconComponent],
    host: { class: 'pui-sheet', '[attr.data-side]': 'side()', '[attr.data-inline]': 'inline()' },
    template: ` <dialog
        #panel
        [attr.aria-label]="label(titleKey())"
        [attr.aria-modal]="inline() ? null : true"
        (cancel)="open.set(false)"
        (pointerdown)="start($event)"
        (pointerup)="end($event)"
    >
        @if (!inline()) {
            <button type="button" [attr.aria-label]="label('Practices.Blocks_close')" (click)="open.set(false)">
                <pui-icon name="close" />
            </button>
        }
        <ng-content />
    </dialog>`,
})
export class PuiSheetComponent {
    readonly open = model(false);
    readonly inline = input(false);
    readonly side = input<'start' | 'end' | 'top' | 'bottom'>('start');
    readonly titleKey = input('Practices.Blocks_menu');
    readonly label = injectLabel();
    private readonly panel = viewChild.required<ElementRef<HTMLDialogElement>>('panel');
    private origin?: PointerEvent;
    constructor() {
        afterRenderEffect(() => {
            const panel = this.panel().nativeElement;
            const inline = this.inline();
            const open = this.open();
            if (panel.open) panel.close();
            if (open) {
                if (inline) panel.setAttribute('open', '');
                else panel.showModal();
            }
        });
    }
    start(event: PointerEvent) {
        this.origin = event;
    }
    end(event: PointerEvent) {
        const start = this.origin;
        this.origin = undefined;
        if (!start || this.inline()) return;
        const panel = this.panel().nativeElement;
        const rect = panel.getBoundingClientRect();
        const outside = (point: PointerEvent) =>
            point.clientX < rect.left ||
            point.clientX > rect.right ||
            point.clientY < rect.top ||
            point.clientY > rect.bottom;
        const deltaX = (event.clientX - start.clientX) * (getComputedStyle(panel).direction === 'rtl' ? -1 : 1);
        const deltaY = event.clientY - start.clientY;
        if (
            (outside(start) && outside(event)) ||
            ({ start: -deltaX, end: deltaX, top: -deltaY, bottom: deltaY }[this.side()] > 80 &&
                start.pointerType === 'touch' &&
                start.target === panel)
        )
            this.open.set(false);
    }
}

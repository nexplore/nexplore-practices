import {
    afterRenderEffect,
    ChangeDetectionStrategy,
    Component,
    computed,
    ElementRef,
    input,
    model,
    signal,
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
        [attr.aria-modal]="inline() ? null : modal()"
        [style.height.dvh]="dragHeight() ?? points()[index()] ?? null"
        [attr.data-dragging]="dragHeight() !== null || null"
        (cancel)="open.set(false)"
        (pointerdown)="start($event)"
        (pointerup)="end($event)"
    >
        @if (!inline()) {
            @if (points().length) {
                <button
                    type="button"
                    class="pui-snap"
                    role="slider"
                    aria-orientation="vertical"
                    [attr.aria-label]="label('Practices.Blocks_resize')"
                    [attr.aria-valuenow]="points()[index()]"
                    [attr.aria-valuemin]="points()[0]"
                    [attr.aria-valuemax]="points()[points().length - 1]"
                    (keydown)="resize($event)"
                    (pointerdown)="drag($event)"
                    (pointermove)="move($event)"
                    (lostpointercapture)="cancelDrag($event)"
                    (pointerup)="snap($event)"
                ></button>
            }
            <button type="button" [attr.aria-label]="label('Practices.Blocks_close')" (click)="open.set(false)">
                <pui-icon name="close" />
            </button>
        }
        <ng-content />
    </dialog>`,
})
export class PuiSheetComponent {
    readonly open = model(false);
    readonly modal = input(true);
    readonly snapPoints = input<readonly `${number}%`[]>([]);
    readonly snapIndex = model(0);
    readonly points = computed(() =>
        this.side() === 'bottom' && !this.inline()
            ? [
                  ...new Set(
                      this.snapPoints()
                          .map((value) => parseFloat(value))
                          .filter((value) => value > 0 && value <= 100),
                  ),
              ].sort((left, right) => left - right)
            : [],
    );
    readonly index = computed(() => Math.max(0, Math.min(this.snapIndex(), this.points().length - 1)));
    protected readonly dragHeight = signal<number | null>(null);
    private gesture?: { pointerId: number; top: number; height: number; point: number };
    resize(event: KeyboardEvent) {
        const last = this.points().length - 1;
        const destinations: Record<string, number> = {
            ArrowUp: this.index() + 1,
            ArrowDown: this.index() - 1,
            Home: 0,
            End: last,
        };
        if (!(event.key in destinations)) return;
        event.preventDefault();
        this.snapIndex.set(Math.min(last, Math.max(0, destinations[event.key])));
    }
    drag(event: PointerEvent) {
        const height = this.panel().nativeElement.getBoundingClientRect().height;
        if (event.button !== 0 || this.gesture || !height) return;
        this.gesture = { pointerId: event.pointerId, top: event.clientY, height, point: this.points()[this.index()] };
        (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    }
    private target(event: PointerEvent) {
        const drag = this.gesture;
        if (!drag || drag.pointerId !== event.pointerId) return null;
        return drag.point * (1 + (drag.top - event.clientY) / drag.height);
    }
    move(event: PointerEvent) {
        const target = this.target(event);
        const points = this.points();
        if (target !== null && points.length)
            this.dragHeight.set(Math.max(0, Math.min(target, points[points.length - 1])));
    }
    cancelDrag(event: PointerEvent) {
        if (this.gesture?.pointerId !== event.pointerId) return;
        this.gesture = undefined;
        this.dragHeight.set(null);
    }
    snap(event: PointerEvent) {
        const points = this.points();
        const target = this.target(event);
        this.cancelDrag(event);
        if (target === null || !points.length) return;
        if (target < points[0] / 2) {
            this.open.set(false);
            return;
        }
        this.snapIndex.set(
            points.reduce(
                (best, value, index) => (Math.abs(value - target) < Math.abs(points[best] - target) ? index : best),
                0,
            ),
        );
    }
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
                else if (this.modal()) panel.showModal();
                else panel.show();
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

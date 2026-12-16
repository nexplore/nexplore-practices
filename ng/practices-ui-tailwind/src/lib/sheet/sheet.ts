import {
    afterRenderEffect,
    ChangeDetectionStrategy,
    Component,
    computed,
    ElementRef,
    inject,
    input,
    model,
    signal,
    viewChild,
} from '@angular/core';
import { injectLabel } from '../labels/labels';
import { PuiDialogViewportDirective } from './dialog-viewport.directive';
import { PuiIconComponent } from '../icons/icon.component';
import { PuiAdaptiveLayout, PuiAdaptivePattern } from '../adaptive-layout/adaptive-layout';

export type PuiSheetSide = 'start' | 'end' | 'top' | 'bottom';
export type PuiSheetPlacement = PuiSheetSide | 'auto' | PuiAdaptivePattern<PuiSheetSide>;
const automatic: PuiAdaptivePattern<PuiSheetSide> = { compact: 'bottom', touch: 'bottom', wide: 'end' };

@Component({
    selector: 'pui-sheet',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconComponent, PuiDialogViewportDirective],
    host: {
        class: 'pui-sheet',
        '[attr.data-side]': 'resolvedSide()',
        '[attr.data-inline]': 'inline()',
        '[attr.data-interaction]': 'interaction()',
    },
    template: ` <dialog
        #panel
        [puiDialogViewport]="open() && !inline()"
        [attr.aria-label]="label(titleKey())"
        [attr.aria-modal]="inline() ? null : modal()"
        [style.height.dvh]="points().length ? (dragHeight() ?? points()[index()]) : null"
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
                    (pointercancel)="cancelDrag($event)"
                    (pointerup)="snap($event)"
                ></button>
            }
            <button
                type="button"
                class="pui-sheet-close"
                [attr.aria-label]="label('Practices.Blocks_close')"
                (click)="open.set(false)"
            >
                <ng-content select="[slot='close-icon']"><pui-icon name="close" /></ng-content>
            </button>
        }
        <div class="pui-sheet-title">
            <ng-content select="[slot='title']">
                @if (!inline()) {
                    <h2 class="text-lg font-semibold m-0">{{ label(titleKey()) }}</h2>
                }
            </ng-content>
        </div>
        <div class="pui-sheet-content"><ng-content /></div>
        <div class="pui-sheet-actions"><ng-content select="[slot='actions']" /></div>
    </dialog>`,
})
export class PuiSheetComponent {
    private readonly _layout = inject(PuiAdaptiveLayout);
    readonly open = model(false);
    readonly interaction = this._layout.interactionWhileOpen(this.open);
    readonly side = input<PuiSheetPlacement>('start');
    readonly resolvedSide = computed(() => {
        const side = this.side();
        if (typeof side === 'string' && side !== 'auto') return side;
        return this._layout.choose(side === 'auto' ? automatic : side, this.interaction());
    });
    readonly modal = input(true);
    readonly snapPoints = input<readonly `${number}%`[]>([]);
    readonly snapIndex = model(0);
    readonly points = computed(() =>
        this.resolvedSide() === 'bottom' && !this.inline()
            ? [
                  ...new Set(
                      this.snapPoints()
                          .map((value) => parseFloat(value))
                          .filter((value) => value > 0 && value <= 100)
                  ),
              ].sort((left, right) => left - right)
            : []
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
                0
            )
        );
    }
    readonly inline = input(false);
    readonly titleKey = input('Practices.Blocks_menu');
    readonly label = injectLabel();
    private readonly panel = viewChild.required<ElementRef<HTMLDialogElement>>('panel');
    private origin?: PointerEvent;
    constructor() {
        afterRenderEffect(() => {
            if (!this.open() || !this.points().length) {
                this.gesture = undefined;
                this.dragHeight.set(null);
                this.origin = undefined;
            }
        });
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
            ({ start: -deltaX, end: deltaX, top: -deltaY, bottom: deltaY }[this.resolvedSide()] > 80 &&
                start.pointerType === 'touch' &&
                start.target === panel)
        )
            this.open.set(false);
    }
}

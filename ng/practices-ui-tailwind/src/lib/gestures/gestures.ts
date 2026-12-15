import {
    ChangeDetectionStrategy,
    Component,
    Directive,
    ElementRef,
    inject,
    input,
    output,
    signal,
} from '@angular/core';
import { PuiIconComponent } from '../icons/icon.component';
import { injectLabel } from '../labels/labels';
export function swipeDistance(start: PointerEvent, end: PointerEvent) {
    const horizontal = end.clientX - start.clientX;
    return Math.abs(horizontal) > Math.max(40, Math.abs(end.clientY - start.clientY) * 1.5) ? horizontal : 0;
}
@Directive({
    selector: '[puiPullToRefresh]',
    exportAs: 'puiPullToRefresh',
    host: {
        class: 'pui-pull-to-refresh',
        '(scroll)': 'atTop.set(host.scrollTop <= 0)',
        '[attr.data-top]': 'atTop()',
        '[attr.aria-busy]': 'busy()',
        '(pointerdown)': 'start($event)',
        '(pointermove)': 'move($event)',
        '(pointercancel)': 'reset()',
        '(pointerup)': 'end($event)',
    },
})
export class PuiPullToRefreshDirective {
    readonly refresh = output<void>({ alias: 'puiPullToRefresh' });
    readonly busy = input(false);
    readonly threshold = input(72);
    readonly distance = signal(0);
    readonly atTop = signal(true);
    private origin?: PointerEvent;
    readonly host: HTMLElement = inject(ElementRef).nativeElement;
    start(event: PointerEvent) {
        if (event.isPrimary && this.host.scrollTop <= 0 && !this.busy()) this.origin = event;
    }
    move(event: PointerEvent) {
        const start = this.origin;
        if (!start || event.pointerId !== start.pointerId) return;
        const delta = event.clientY - start.clientY;
        if (this.host.scrollTop > 0 || delta < 0 || Math.abs(event.clientX - start.clientX) > delta) {
            this.reset();
            return;
        }
        if (delta > 8) this.host.setPointerCapture(event.pointerId);
        this.distance.set(delta);
    }
    reset() {
        this.origin = undefined;
        this.distance.set(0);
    }
    end(event: PointerEvent) {
        if (this.origin?.pointerId === event.pointerId && this.distance() >= this.threshold() && !this.busy())
            this.refresh.emit();
        this.reset();
    }
}
@Component({
    selector: 'pui-refresh-indicator',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconComponent],
    host: { class: 'pui-refresh-indicator', 'aria-live': 'polite' },
    template: `<button type="button" [disabled]="pull.busy()" (click)="pull.refresh.emit()">
        @if (pull.busy()) {
            <pui-icon name="spinner" />{{ label('Practices.Labels_Pending') }}
        } @else {
            {{ label(pull.distance() >= pull.threshold() ? 'Practices.Blocks_release' : 'Practices.Blocks_refresh') }}
        }
    </button>`,
})
export class PuiRefreshIndicatorComponent {
    readonly pull = inject(PuiPullToRefreshDirective);
    readonly label = injectLabel();
}
export interface SwipeAction {
    label: string;
    run: () => void;
}
@Directive({
    selector: '[puiSwipeActions]',
    exportAs: 'puiSwipeActions',
    host: {
        class: 'pui-swipe-actions',
        '[attr.data-reveal]': 'side()',
        '[attr.data-drag]': 'drag() ? (drag() > 0 ? "leading" : "trailing") : null',
        '[style.--swipe-shift]': 'drag() * direction + "px"',
        '[style.--swipe-width]': 'width() + "px"',
        '(pointerdown)': 'start($event)',
        '(pointermove)': 'move($event)',
        '(pointerup)': 'end($event)',
        '(pointercancel)': 'cancel($event)',
        '(lostpointercapture)': '$event.target === $event.currentTarget && cancel($event)',
        '(click)': 'suppressClick($event)',
        '(keydown.escape)': 'side.set(null)',
    },
})
export class PuiSwipeActionsDirective {
    readonly leading = input<readonly SwipeAction[]>([]);
    readonly trailing = input<readonly SwipeAction[]>([]);
    readonly fullSwipe = input(false);
    readonly side = signal<'leading' | 'trailing' | 'all' | null>(null);
    readonly drag = signal(0);
    readonly width = () => Math.abs(this.drag());
    readonly armed = signal(false);
    direction = 1;
    private dragged = false;
    private origin?: PointerEvent;
    start(event: PointerEvent) {
        if (!event.isPrimary || event.button !== 0) return;
        this.dragged = false;
        if (event.target instanceof Element && event.target.closest('button, input, select, textarea')) return;
        this.direction = getComputedStyle(event.currentTarget as HTMLElement).direction === 'rtl' ? -1 : 1;
        this.origin = event;
    }
    move(event: PointerEvent) {
        const start = this.origin;
        if (!start || start.pointerId !== event.pointerId) return;
        const delta = (event.clientX - start.clientX) * this.direction;
        const vertical = Math.abs(event.clientY - start.clientY);
        if (!this.dragged && Math.max(Math.abs(delta), vertical) < 8) return;
        if (!this.dragged && vertical * 1.5 >= Math.abs(delta)) return this.cancel(event);
        const host = event.currentTarget as HTMLElement;
        if (!this.dragged) {
            host.setPointerCapture(event.pointerId);
            this.dragged = true;
        }
        const available = delta > 0 ? this.leading() : this.trailing();
        this.drag.set(
            available.length && !this.side() ? Math.sign(delta) * Math.min(Math.abs(delta), host.clientWidth) : 0
        );
        this.armed.set(this.fullSwipe() && this.width() > host.clientWidth * 0.75);
    }
    suppressClick(event: MouseEvent) {
        if (this.dragged && event.detail) {
            event.preventDefault();
            event.stopPropagation();
        }
    }
    cancel(event: PointerEvent) {
        if (this.origin?.pointerId !== event.pointerId) return;
        this.origin = undefined;
        this.drag.set(0);
        this.armed.set(false);
    }
    end(event: PointerEvent) {
        const start = this.origin;
        if (!start || event.pointerId !== start.pointerId) return;
        this.cancel(event);
        const host = event.currentTarget as HTMLElement;
        const offset = swipeDistance(start, event) * this.direction;
        if (!offset) return;
        const side = offset > 0 ? 'leading' : 'trailing';
        if (this.side()) {
            if (this.side() !== side) this.side.set(null);
            return;
        }
        const actions = this[side]();
        if (!actions.length) {
            this.side.set(null);
            return;
        }
        if (this.fullSwipe() && Math.abs(offset) > host.clientWidth * 0.75) this.invoke(actions[0]);
        else this.side.set(side);
    }
    invoke(action: SwipeAction) {
        this.side.set(null);
        action.run();
    }
}
@Component({
    selector: 'pui-swipe-action',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconComponent],
    host: { class: 'pui-swipe-action' },
    template: `<button
            #toggle
            data-part="toggle"
            type="button"
            [attr.aria-label]="label('Practices.Blocks_actions')"
            [attr.aria-expanded]="!!swipe.side()"
            (click)="swipe.side.set(swipe.side() ? null : 'all')"
        >
            <pui-icon [name]="swipe.side() ? 'close' : 'more'" />
        </button>
        @if (swipe.drag()) {
            <span data-part="hint" aria-hidden="true" [class.armed]="swipe.armed()">
                @if (swipe.armed()) {
                    <pui-icon name="check" size="s" />
                }
                {{ label((swipe.drag() > 0 ? swipe.leading() : swipe.trailing())[0].label) }}
            </span>
        } @else if (swipe.side()) {
            <div data-part="tray">
                @for (action of actions(); track action) {
                    <button
                        type="button"
                        (keydown.escape)="toggle.focus()"
                        (click)="toggle.focus(); swipe.invoke(action)"
                    >
                        {{ label(action.label) }}
                    </button>
                }
            </div>
        }`,
})
export class PuiSwipeActionComponent {
    readonly swipe = inject(PuiSwipeActionsDirective);
    readonly label = injectLabel();
    actions() {
        const side = this.swipe.side();
        return side === 'leading' || side === 'trailing'
            ? this.swipe[side]()
            : [...this.swipe.leading(), ...this.swipe.trailing()];
    }
}

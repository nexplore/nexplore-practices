import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, model } from '@angular/core';
import { injectLabel } from '../labels/labels';
export type PaneDirection = 'horizontal' | 'vertical';
export function constrainRatio(value: number, min: number, max: number) {
    return Math.max(0, Math.min(1, Math.max(min, Math.min(max, value))));
}
@Component({
    selector: 'pui-pane-group',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'pui-pane-group',
        '[attr.data-orientation]': 'orientation()',
        '[style.--pui-first]': 'first()',
        '[style.--pui-last]': 'last()',
    },
    template: `<ng-content />`,
})
export class PuiPaneGroupComponent {
    readonly orientation = input<PaneDirection>('horizontal');
    readonly ratio = model(0.5);
    readonly minimum = input(0.1);
    readonly maximum = input(0.9);
    readonly resetRatio = input(0.5);
    readonly collapsible = input(false);
    readonly vertical = computed(() => this.orientation() === 'vertical');
    readonly current = computed(() =>
        this.collapsible() && this.ratio() === 0 ? 0 : constrainRatio(this.ratio(), this.minimum(), this.maximum()),
    );
    readonly first = computed(() => `${this.current()}fr`);
    readonly last = computed(() => `${1 - this.current()}fr`);
    readonly host: HTMLElement = inject(ElementRef).nativeElement;
    resize(value: number) {
        this.ratio.set(
            this.collapsible() && value < this.minimum() / 2
                ? 0
                : constrainRatio(value, this.minimum(), this.maximum()),
        );
    }
}
@Component({
    selector: 'pui-pane',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'pui-pane',
        role: 'region',
        '[attr.aria-label]': 'label(titleKey())',
        '[attr.inert]': "hidden()? '':null",
    },
    template: `<ng-content />`,
})
export class PuiPaneComponent {
    readonly titleKey = input.required<string>();
    readonly label = injectLabel();
    private readonly host: HTMLElement = inject(ElementRef).nativeElement;
    private readonly group = inject(PuiPaneGroupComponent);
    hidden() {
        return this.group.current() === 0 && !this.host.previousElementSibling;
    }
}
@Component({
    selector: 'pui-pane-handle',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'pui-pane-handle',
        role: 'separator',
        tabindex: '0',
        '[attr.aria-label]': "label('Practices.Blocks_resize')",
        '[attr.aria-orientation]': "group.vertical()?'horizontal':'vertical'",
        '[attr.aria-valuenow]': 'group.current()*100',
        '[attr.aria-valuemin]': 'group.collapsible()?0:group.minimum()*100',
        '[attr.aria-valuemax]': 'group.maximum()*100',
        '(keydown)': 'key($event)',
        '(dblclick)': 'group.resize(group.resetRatio())',
        '(pointerdown)': 'begin($event)',
        '(pointermove)': 'drag($event)',
    },
    template: `<span aria-hidden="true"></span>`,
})
export class PuiPaneHandleComponent {
    readonly group = inject(PuiPaneGroupComponent);
    readonly label = injectLabel();
    private origin = 0;
    private initial = 0;
    begin(event: PointerEvent) {
        if (event.button !== 0) return;
        this.origin = this.group.vertical() ? event.clientY : event.clientX;
        this.initial = this.group.current();
        (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    }
    drag(event: PointerEvent) {
        const handle = event.currentTarget as HTMLElement;
        if (!handle.hasPointerCapture(event.pointerId)) return;
        const host = this.group.host;
        const vertical = this.group.vertical();
        const available = vertical ? host.clientHeight - handle.offsetHeight : host.clientWidth - handle.offsetWidth;
        const delta = (vertical ? event.clientY : event.clientX) - this.origin;
        if (available > 0) this.group.resize(this.initial + (delta * this.direction()) / available);
    }
    private direction() {
        return !this.group.vertical() && getComputedStyle(this.group.host).direction === 'rtl' ? -1 : 1;
    }
    key(event: KeyboardEvent) {
        const group = this.group;
        const down = group.vertical() ? 'ArrowDown' : 'ArrowRight';
        const up = group.vertical() ? 'ArrowUp' : 'ArrowLeft';
        const step = (event.shiftKey ? 0.1 : 0.02) * this.direction();
        const values: Record<string, number> = {
            [down]: group.current() + step,
            [up]: group.current() - step,
            Home: 0,
            End: 1,
            Enter: group.current() && group.collapsible() ? 0 : group.resetRatio(),
        };
        if (!(event.key in values)) return;
        event.preventDefault();
        group.resize(values[event.key]);
    }
}

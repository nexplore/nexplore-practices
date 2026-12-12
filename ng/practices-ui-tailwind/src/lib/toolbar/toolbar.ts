import {
    afterRenderEffect,
    ChangeDetectionStrategy,
    Component,
    Directive,
    ElementRef,
    inject,
    input,
    signal,
} from '@angular/core';
import { CdkMenuModule } from '@angular/cdk/menu';
import { ToolbarAction } from '../desktop-menu/desktop-menu';
import { injectLabel } from '../labels/labels';
import { PuiIconComponent } from '../icons/icon.component';
export function visibleActions(widths: number[], available: number, trigger: number) {
    const total = widths.reduce((sum, width) => sum + width, 0);
    if (total <= available) return widths.length;
    let remaining = available - trigger;
    const end = widths.findIndex((width) => (remaining -= width) < 0);
    return end === -1 ? widths.length : end;
}
@Directive({
    selector: '[puiToolbarOverflow]',
    exportAs: 'puiToolbarOverflow',
    host: { class: 'pui-toolbar-overflow', '(keydown)': 'key($event)' },
})
export class PuiToolbarOverflowDirective {
    readonly count = signal(Infinity);
    private readonly host: HTMLElement = inject(ElementRef).nativeElement;
    constructor() {
        afterRenderEffect((cleanup) => {
            if (typeof ResizeObserver === 'undefined') return;
            const measure = () => {
                const probes = Array.from(this.host.querySelectorAll<HTMLElement>('.pui-toolbar-probes>button'));
                const trigger = probes.pop();
                if (trigger)
                    this.count.set(
                        visibleActions(
                            probes.map((item) => item.getBoundingClientRect().width),
                            this.host.clientWidth,
                            trigger.getBoundingClientRect().width,
                        ),
                    );
            };
            const observer = new ResizeObserver(measure);
            observer.observe(this.host);
            const probes = this.host.querySelector('.pui-toolbar-probes');
            if (probes) observer.observe(probes);
            cleanup(() => observer.disconnect());
            measure();
        });
    }
    key(event: KeyboardEvent) {
        const items = Array.from(this.host.querySelectorAll<HTMLElement>(':scope>button:not(:disabled)'));
        const index = items.indexOf(event.target as HTMLElement);
        if (index < 0) return;
        const last = items.length - 1;
        const keys: Record<string, number> = {
            Home: 0,
            End: last,
            ArrowRight: (index + 1) % items.length,
            ArrowLeft: (index + last) % items.length,
        };
        if (event.key in keys) {
            event.preventDefault();
            items[keys[event.key]].focus();
        }
    }
}
@Component({
    selector: 'pui-toolbar',
    changeDetection: ChangeDetectionStrategy.OnPush,
    hostDirectives: [PuiToolbarOverflowDirective],
    imports: [CdkMenuModule, PuiIconComponent],
    host: { class: 'pui-toolbar', role: 'toolbar', '[attr.aria-label]': "label('Practices.Blocks_actions')" },
    template: ` <div class="pui-toolbar-probes" inert aria-hidden="true">
            @for (item of actions(); track item) {
                <button type="button">{{ label(item.label) }}</button>
            }
            <button type="button"><pui-icon name="more" /></button>
        </div>
        @for (item of actions().slice(0, overflow.count()); track item) {
            <button type="button" [disabled]="item.disabled" (click)="item.run()">{{ label(item.label) }}</button>
        }
        @if (actions().length > overflow.count()) {
            <button type="button" [cdkMenuTriggerFor]="menu" [attr.aria-label]="label('Practices.Blocks_more')">
                <pui-icon name="more" />
            </button>
        }
        <ng-template #menu
            ><div cdkMenu class="pui-toolbar-menu">
                @for (item of actions().slice(overflow.count()); track item) {
                    <button
                        type="button"
                        cdkMenuItem
                        [cdkMenuItemDisabled]="!!item.disabled"
                        (cdkMenuItemTriggered)="item.run()"
                    >
                        {{ label(item.label) }}
                    </button>
                }
            </div></ng-template
        >`,
})
export class PuiToolbarComponent {
    readonly actions = input.required<readonly ToolbarAction[]>();
    readonly overflow = inject(PuiToolbarOverflowDirective);
    readonly label = injectLabel();
}

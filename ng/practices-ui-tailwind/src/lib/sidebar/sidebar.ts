import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { ShellCore } from '../shell-core/shell-core';
import { PuiSheetComponent } from '../sheet/sheet';
@Component({
    selector: 'pui-sidebar',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiSheetComponent],
    host: {
        class: 'pui-sidebar',
        '[attr.data-side]': 'side()',
        '[attr.data-variant]': 'variant()',
        '[attr.data-overlay]': 'core.overlay(side())',
        '[attr.data-collapsed]': '!core.open(side())',
    },
    template: ` <pui-sheet
        [side]="side()"
        [inline]="!core.overlay(side())"
        [open]="core.open(side()) || (!core.overlay(side()) && (variant() === 'rail' || variant() === 'fixed'))"
        (openChange)="core.collapse(side())"
        ><aside><ng-content /></aside
    ></pui-sheet>`,
})
export class PuiSidebarComponent {
    readonly core = inject(ShellCore);
    readonly side = input<'start' | 'end'>('start');
    readonly variant = input<'fixed' | 'rail' | 'collapsible' | 'floating' | 'inset'>('collapsible');
}

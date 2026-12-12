import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { injectLabel } from '../labels/labels';
@Component({
    selector: 'pui-action-bar',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'pui-action-bar',
        '[attr.data-position]': 'position()',
        role: 'group',
        '[attr.aria-label]': "label('Practices.Blocks_actions')",
    },
    template: `<ng-content />`,
})
export class PuiActionBarComponent {
    readonly label = injectLabel();
    readonly position = input<'top' | 'bottom'>('bottom');
}

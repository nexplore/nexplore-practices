import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IconSizeInput } from './icon.interface';

/**
 * Circular badge displaying a short index or letter (e.g. step numbers or row markers).
 */
@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-icon-enumeration',
    host: {
        class: 'pui-icon-enumeration',
        '[attr.data-color]': "color() ?? 'highlight'",
        '[attr.data-size]': 'size() ?? null',
    },
    template: `<span class="pui-icon-enumeration__label"><ng-content /></span>`,
})
export class PuiIconEnumerationComponent {
    readonly color = input<'highlight' | 'bgdark' | 'red' | 'green' | undefined>(undefined);
    readonly size = input<IconSizeInput | undefined>(undefined);
}

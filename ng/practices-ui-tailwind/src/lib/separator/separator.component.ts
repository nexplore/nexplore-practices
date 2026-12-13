import { booleanAttribute, ChangeDetectionStrategy, Component, input } from '@angular/core';

export type PuiSeparatorOrientation = 'horizontal' | 'vertical';

/**
 * Visual or semantic divider between content sections.
 *
 * Decorative by default (`role="none"`). Set `[decorative]="false"` to expose `role="separator"`
 * and `aria-orientation` to assistive technologies.
 */
@Component({
    selector: 'pui-separator',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: ``,
    host: {
        class: 'pui-separator',
        '[attr.data-orientation]': 'orientation()',
        '[attr.role]': "decorative() ? 'none' : 'separator'",
        '[attr.aria-orientation]': 'decorative() ? null : orientation()',
    },
})
export class PuiSeparatorComponent {
    readonly orientation = input<PuiSeparatorOrientation>('horizontal');
    readonly decorative = input(true, { transform: booleanAttribute });
}

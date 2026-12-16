import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type PuiBadgeVariant = 'default' | 'secondary' | 'outline' | 'destructive' | 'success';
export type PuiBadgeSize = 'sm' | 'default';

/**
 * Compact status or count pill styled via semantic tokens.
 *
 * ```html
 * <pui-badge variant="success">Active</pui-badge>
 * <pui-badge variant="outline" size="sm">3</pui-badge>
 * ```
 */
@Component({
    selector: 'pui-badge',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<ng-content />`,
    host: {
        class: 'pui-badge',
        '[attr.data-variant]': 'variant()',
        '[attr.data-size]': 'size()',
    },
})
export class PuiBadgeComponent {
    readonly variant = input<PuiBadgeVariant>('default');
    readonly size = input<PuiBadgeSize>('default');
}

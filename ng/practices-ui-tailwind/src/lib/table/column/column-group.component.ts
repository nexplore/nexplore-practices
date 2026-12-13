import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Groups columns under a common header (multi-level header). The group header spans the visible columns of the
 * group; in `pui-grid-table` with a row layout it spans their tracks.
 *
 * ```html
 * <pui-column-group label="Person">
 *     <pui-column name="firstName" label="First name" />
 *     <pui-column name="lastName" label="Last name" />
 * </pui-column-group>
 * ```
 */
@Component({
    selector: 'pui-column-group',
    template: '',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-column-group' },
})
export class PuiColumnGroupComponent {
    readonly label = input.required<string>();
}

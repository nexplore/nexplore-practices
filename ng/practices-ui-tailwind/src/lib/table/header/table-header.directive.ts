import { booleanAttribute, computed, Directive, inject, input } from '@angular/core';
import { PuiTableDirective } from '../table.directive';

/**
 * Header row group (`<thead>`) of a composable `puiTable`.
 */
@Directive({
    selector: 'thead[puiTableHeader]',
    host: {
        class: 'pui-table-header',
        role: 'rowgroup',
        '[attr.data-sticky]': "effectiveSticky() ? 'true' : null",
    },
})
export class PuiTableHeaderDirective {
    private readonly _table = inject(PuiTableDirective, { optional: true });

    /** Overrides the table's `useStickyHeader` input for this header group. */
    readonly sticky = input<boolean | undefined, unknown>(undefined, {
        transform: (value: unknown) => (value === undefined ? undefined : booleanAttribute(value)),
    });

    readonly effectiveSticky = computed(() => this.sticky() ?? !!this._table?.useStickyHeader());
}

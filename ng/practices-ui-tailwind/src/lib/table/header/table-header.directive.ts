import { booleanAttribute, computed, Directive, inject, input } from '@angular/core';
import { PuiTableDirective } from '../table.directive';

/**
 * Header row group (`<thead>`) of a composable `puiTable`.
 */
@Directive({
    selector: 'thead[puiTableHeader]',
    host: {
        role: 'rowgroup',
        '[class.sticky]': 'effectiveSticky()',
        '[class.top-0]': 'effectiveSticky()',
        '[class.z-sticky]': 'effectiveSticky()',
        '[class.border-b]': 'effectiveSticky()',
        '[class.border-border-muted]': 'effectiveSticky()',
        '[class.bg-surface]': 'effectiveSticky()',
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

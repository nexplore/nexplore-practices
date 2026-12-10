import { booleanAttribute, computed, Directive, inject, input } from '@angular/core';
import { PuiTableHeaderDirective } from '../header/table-header.directive';
import { PuiTableDirective } from '../table.directive';

/**
 * Row (`<tr>`) of a composable `puiTable`.
 */
@Directive({
    selector: 'tr[puiTableRow]',
    host: {
        class: 'group font-light',
        role: 'row',
        '[class.border-border-muted]': 'isGridLayout() && !isHeaderRow',
        '[class.last-of-type:border-border-strong]': 'isGridLayout() && !isHeaderRow',
        '[class.border-b]': 'isGridLayout() && borderBottom()',
        '[class.border-t]': 'isGridLayout() && borderTop()',
    },
})
export class PuiTableRowDirective {
    private readonly _table = inject(PuiTableDirective, { optional: true });
    readonly isHeaderRow = inject(PuiTableHeaderDirective, { optional: true }) !== null;

    readonly borderBottom = input(true, { transform: booleanAttribute });

    readonly borderTop = input(false, { transform: booleanAttribute });

    readonly isGridLayout = computed(() => !!this._table?.useGridLayout());
}

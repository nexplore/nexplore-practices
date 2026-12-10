import { booleanAttribute, computed, Directive, inject, input } from '@angular/core';
import { PuiTableHeaderDirective } from '../header/table-header.directive';
import { PuiTableDirective } from '../table.directive';

/**
 * Row (`<tr>`) of a composable `puiTable`.
 */
@Directive({
    selector: 'tr[puiTableRow]',
    host: {
        class: 'pui-table-row',
        role: 'row',
        '[attr.data-header]': "isHeaderRow ? 'true' : null",
        '[attr.data-layout]': "isGridLayout() ? 'grid' : 'table'",
        '[attr.data-border-bottom]': "borderBottom() ? 'true' : 'false'",
        '[attr.data-border-top]': "borderTop() ? 'true' : null",
    },
})
export class PuiTableRowDirective {
    private readonly _table = inject(PuiTableDirective, { optional: true });
    readonly isHeaderRow = inject(PuiTableHeaderDirective, { optional: true }) !== null;

    readonly borderBottom = input(true, { transform: booleanAttribute });

    readonly borderTop = input(false, { transform: booleanAttribute });

    readonly isGridLayout = computed(() => !!this._table?.useGridLayout());
}

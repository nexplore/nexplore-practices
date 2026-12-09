import { booleanAttribute, computed, Directive, inject, input } from '@angular/core';
import { PuiTableFooterComponent } from '../footer/table-footer.component';
import { PuiTableRowComponent } from '../row/table-row.component';

@Directive({
    selector: '[puiTableCell]',
    host: {
        class: 'border-dark-gray-68 table-cell overflow-hidden text-ellipsis align-middle leading-tight group-last-of-type:border-b-black',
        '[class.p-3]': '!noPadding()',
        '[class.border-b]': 'borderBottom()',
        '[class.border-t]': 'borderTop()',
        '[class.font-medium]': 'isFooterCell',
    },
})
export class PuiTableCellDirective {
    private readonly _parentRow = inject(PuiTableRowComponent, { optional: true });

    readonly isFooterCell = inject(PuiTableFooterComponent, { optional: true }) !== null;

    readonly noPadding = input(false, { transform: booleanAttribute });

    readonly borderBottom = computed(() => this._parentRow?.borderBottom() ?? true);

    readonly borderTop = computed(() => !!this._parentRow?.borderTop());
}

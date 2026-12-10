import { booleanAttribute, computed, Directive, inject, input } from '@angular/core';
import { PuiAddTitleIfEllipsisDirective } from '../../util/add-title-if-ellipsis.directive';
import { PuiTableFooterDirective } from '../footer/table-footer.directive';
import { PuiTableRowDirective } from '../row/table-row.directive';
import { PuiTableDirective } from '../table.directive';

/**
 * Data or footer cell (`<td>`) of a composable `puiTable`.
 */
@Directive({
    selector: 'td[puiTableCell], [puiTableCell]',
    hostDirectives: [PuiAddTitleIfEllipsisDirective],
    host: {
        class: 'border-dark-gray-68 overflow-hidden text-ellipsis align-middle leading-tight group-last-of-type:border-b-black',
        '[attr.role]': 'cellRole()',
        '[class.p-3]': '!noPadding()',
        '[class.border-b]': 'borderBottom()',
        '[class.border-t]': 'borderTop()',
        '[class.font-medium]': 'isFooterCell',
        '[class.text-left]': "align() === 'left'",
        '[class.text-center]': "align() === 'center'",
        '[class.text-right]': "align() === 'right'",
    },
})
export class PuiTableCellDirective {
    private readonly _table = inject(PuiTableDirective, { optional: true });
    private readonly _parentRow = inject(PuiTableRowDirective, { optional: true });
    private readonly _parentFooter = inject(PuiTableFooterDirective, { optional: true });

    readonly isFooterCell = !!this._parentFooter?.isTfoot;

    readonly align = input<'center' | 'right' | 'left'>('left');

    readonly noPadding = input(false, { transform: booleanAttribute });

    readonly borderBottom = computed(() => this._parentRow?.borderBottom() ?? true);

    readonly borderTop = computed(() => !!this._parentRow?.borderTop());

    readonly cellRole = computed(() => (this._table?.effectiveRole() === 'grid' ? 'gridcell' : 'cell'));
}

import { booleanAttribute, computed, Directive, ElementRef, inject, input } from '@angular/core';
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
        class: 'border-border-muted overflow-hidden text-ellipsis align-middle leading-tight group-last-of-type:border-b-border-strong',
        '[attr.role]': 'cellRole()',
        '[attr.colspan]': 'colspanAttr()',
        '[attr.data-colspan]': "isFullSpan() ? 'full' : null",
        '[style.--pui-colspan]': 'cssColspan()',
        '[class.p-3]': '!noPadding()',
        '[class.border-b]': '!isGridLayout() && borderBottom()',
        '[class.border-t]': '!isGridLayout() && borderTop()',
        '[class.font-medium]': 'isFooterCell',
        '[class.text-left]': "align() === 'left'",
        '[class.text-center]': "align() === 'center'",
        '[class.text-right]': "align() === 'right'",
    },
})
export class PuiTableCellDirective {
    private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly _table = inject(PuiTableDirective, { optional: true });
    private readonly _parentRow = inject(PuiTableRowDirective, { optional: true });
    private readonly _parentFooter = inject(PuiTableFooterDirective, { optional: true });

    readonly isFooterCell = !!this._parentFooter?.isTfoot;

    readonly align = input<'center' | 'right' | 'left'>('left');

    readonly noPadding = input(false, { transform: booleanAttribute });

    /**
     * Number of columns this cell spans (or `'full'` / `>= 100` to span the full width in grid layout).
     * Mirrors native `colspan` on `<td>` and sets `--pui-colspan` for CSS grid layout.
     */
    readonly colspan = input<number | string | undefined>(undefined);

    readonly isGridLayout = computed(() => !!this._table?.useGridLayout());

    readonly isFullSpan = computed(() => {
        const span = this.colspan();
        return span === 'full' || (span !== undefined && Number(span) >= 100);
    });

    readonly cssColspan = computed(() => {
        if (this.isFullSpan()) {
            return null;
        }
        return this.colspan() ?? null;
    });

    readonly colspanAttr = computed(() => {
        if (this._elementRef.nativeElement.tagName !== 'TD') {
            return null;
        }
        const span = this.colspan();
        if (span === 'full') {
            return 100;
        }
        return span ?? null;
    });

    readonly borderBottom = computed(() => this._parentRow?.borderBottom() ?? true);

    readonly borderTop = computed(() => !!this._parentRow?.borderTop());

    readonly cellRole = computed(() => (this._table?.effectiveRole() === 'grid' ? 'gridcell' : 'cell'));
}

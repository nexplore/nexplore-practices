import { NgTemplateOutlet } from '@angular/common';
import { PuiLayoutMotionDirective } from '../../common/layout-motion.directive';
import { ChangeDetectionStrategy, Component, computed, forwardRef, input } from '@angular/core';
import { PuiColumnResizeDirective } from '../behaviors/column-resize.directive';
import { PuiSelectableRowDirective } from '../behaviors/selectable-row.directive';
import { PuiSortHeaderDirective } from '../behaviors/sort-header.directive';
import { PuiStickyColumnDirective } from '../behaviors/sticky-column.directive';
import { COLUMN_SIZING } from '../core/features/column-sizing.feature';
import { COLUMN_SIZING_STATE } from '../core/table-state';
import { TableColumnModel } from '../core/table-feature';
import { PuiCellComponent, PuiFooterCellComponent } from '../parts/cell.component';
import { PuiHeaderCellComponent } from '../parts/header-cell.component';
import { PuiHeaderRowComponent, PuiRowComponent } from '../parts/row.component';
import { PuiTableEmptyComponent } from '../status/table-empty.component';
import { PuiTableLoadingComponent } from '../status/table-loading.component';
import { PuiTableStatusComponent } from '../status/table-status.component';
import { PuiTableHost } from '../table-host';
import { PuiTableLayoutBase } from './table-layout-base';

/** A run of adjacent columns under the same header group (`null` label: columns without group) */
export interface PuiHeaderGroupSpan {
    readonly label: string | null;
    readonly span: number;
}

const FIXED_LENGTH = /^\d+(\.\d+)?(px|rem|em|ch|%)$/;

/**
 * Data table rendered as a native `<table>`: semantic rows and cells, `<colgroup>` widths from the column sizes,
 * sticky header and pinned columns. Columns are `pui-column` elements; behaviors and state are directives on the
 * table (`puiSelection`, `[(puiSorting)]`, `(puiRowClick)`, ...).
 *
 * ```html
 * <pui-table [data]="people" label="People">
 *     <pui-column name="name" label="Name" sortable />
 *     <pui-column name="city" label="City" />
 * </pui-table>
 * ```
 */
@Component({
    selector: 'pui-table',
    exportAs: 'puiTable',
    templateUrl: './table.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: PuiTableHost, useExisting: forwardRef(() => PuiTableComponent) }],
    imports: [
        PuiLayoutMotionDirective,
        NgTemplateOutlet,
        PuiHeaderRowComponent,
        PuiRowComponent,
        PuiHeaderCellComponent,
        PuiCellComponent,
        PuiFooterCellComponent,
        PuiSortHeaderDirective,
        PuiColumnResizeDirective,
        PuiStickyColumnDirective,
        PuiSelectableRowDirective,
        PuiTableEmptyComponent,
        PuiTableLoadingComponent,
        PuiTableStatusComponent,
    ],
    host: {
        class: 'pui-table',
        '[attr.data-busy]': 'core.busy() || null',
    },
})
export class PuiTableComponent<TData = any> extends PuiTableLayoutBase<TData> {
    readonly layout = 'table' as const;
    private readonly _sizing = this.core.use(COLUMN_SIZING);

    /** Visible caption above the table (also its accessible name) */
    readonly caption = input<string | undefined>(undefined);

    readonly columns = this.core.columns;

    /** Header groups as runs of adjacent columns; empty when no column is in a `pui-column-group` */
    readonly headerGroups = computed<readonly PuiHeaderGroupSpan[]>(() => {
        const columns = this.columns();
        const groups = columns.map((column) => this.columnDefinition(column.id)?.group() ?? null);
        if (groups.every((group) => group === null)) return [];
        const spans: { label: string | null; span: number }[] = [];
        for (const group of groups) {
            const last = spans[spans.length - 1];
            if (last && last.label === group) last.span++;
            else spans.push({ label: group, span: 1 });
        }
        return spans;
    });

    /** Fixed table layout once a column was resized, so widths apply exactly */
    readonly fixedLayout = computed(() => Object.keys(this.core.state(COLUMN_SIZING_STATE)()).length > 0);

    private readonly _colWidths = computed(() => {
        const fixed = this.fixedLayout();
        const measured = this.columnWidths();
        return this.columns().map((column) => {
            const resized = this._sizing.size(column.id);
            if (resized !== undefined) return `${resized}px`;
            const size = column.def.size;
            if (size && FIXED_LENGTH.test(size)) return size;
            return fixed && measured[column.id] !== undefined ? `${measured[column.id]}px` : null;
        });
    });

    /** Width of each `<col>` in display order */
    colWidth(index: number): string | null {
        return this._colWidths()[index] ?? null;
    }

    /** Table width in fixed layout: the sum of the column widths, when all are known in pixels */
    readonly tableWidth = computed(() => {
        if (!this.fixedLayout()) return null;
        let sum = 0;
        for (const width of this._colWidths()) {
            if (!width?.endsWith('px')) return null;
            sum += parseFloat(width);
        }
        return `${sum}px`;
    });

    protected headerRowCount(): number {
        return this.headerGroups().length ? 2 : 1;
    }

    protected sortId(column: TableColumnModel<TData>): string | null {
        return column.def.sortable ? column.id : null;
    }

    protected resizeId(column: TableColumnModel<TData>): string | null {
        return column.def.resizable ? column.id : null;
    }
}

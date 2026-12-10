import { NgTemplateOutlet } from '@angular/common';
import {
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    contentChild,
    contentChildren,
    inject,
    input,
    model,
    output,
    viewChild,
} from '@angular/core';
import { OrderDirection } from '@nexplore/practices-ui';
import { PuiSelectableDirective, PuiSelectionDirective } from '../../selection/selection.directive';
import {
    PuiTableSelectableDirective,
    PuiTableSelectionCheckboxComponent,
    PuiTableSelectionDirective,
} from '../../selection/table-selection.directive';
import { PuiSelectAllIndeterminateEvent, PuiSelectionMode } from '../../selection/types';
import { PuiTableBodyDirective } from '../body/table-body.directive';
import { PuiTableCaptionDirective } from '../caption/table-caption.directive';
import { PuiTableCellDirective } from '../cell/table-cell.directive';
import { PuiTableColumnDefDirective } from '../column-def/table-column-def.directive';
import { PuiTableColumnLabelComponent } from '../column-label/table-column-label.component';
import { PuiTableViewSourceDirective } from '../data-source/table-view-source.directive';
import { PuiTableFooterDirective } from '../footer/table-footer.directive';
import { PuiTableHeadDirective } from '../head/table-head.directive';
import { PuiTableHeaderDirective } from '../header/table-header.directive';
import { PuiTablePaginationInfiniteScrollComponent } from '../infinite-scroll/table-pagination-infinite-scroll.component';
import { PuiTablePageSizeComponent } from '../pagination/table-page-size.component';
import { PuiTablePaginationComponent } from '../pagination/table-pagination.component';
import { PuiTableRowActionTriggerDirective } from '../row-action/table-row-action-trigger.directive';
import { PuiTableRowDirective } from '../row/table-row.directive';
import { PuiTableSortButtonComponent } from '../sort/table-sort.component';
import { PuiTableEmptyComponent } from '../state/table-empty.component';
import { PuiTableLoadingComponent } from '../state/table-loading.component';
import { PuiTableStatusComponent } from '../state/table-status.component';
import { TableColumnItem } from '../table-view-source';
import { PuiTableDirective } from '../table.directive';
import { CssGridSize } from '../table.types';
import {
    PuiDataTableCaptionDefDirective,
    PuiDataTableEmptyDefDirective,
    PuiDataTableFooterDirective,
    PuiDataTableLoadingDefDirective,
    PuiDataTablePaginationDirective,
    PuiDataTableRowActionsDefDirective,
    PuiDataTableSelectionCellDefDirective,
    PuiDataTableSelectionHeaderDefDirective,
    PuiDataTableStatusDefDirective,
    PuiDataTableToolbarDirective,
} from './data-table-slots.directive';

/**
 * Composable high-level data table built directly on top of the `puiTable*` directives,
 * `puiTableColumnDef`, and `puiTableViewSource`.
 *
 * Provides concise syntax for common tables while keeping every area (columns, toolbar, caption,
 * empty, loading, status, pagination, footer, row actions, and selection checkboxes) overridable
 * via content children or `ng-template` slots.
 */
@Component({
    selector: 'pui-data-table',
    exportAs: 'puiDataTable',
    templateUrl: './data-table.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    hostDirectives: [
        {
            directive: PuiTableViewSourceDirective,
            inputs: ['puiTableViewSource: tableViewSource', 'columnTranslationPrefix', 'statusOptions'],
        },
    ],
    imports: [
        NgTemplateOutlet,
        PuiTableDirective,
        PuiTableHeaderDirective,
        PuiTableBodyDirective,
        PuiTableFooterDirective,
        PuiTableCaptionDirective,
        PuiTableRowDirective,
        PuiTableHeadDirective,
        PuiTableCellDirective,
        PuiTableSortButtonComponent,
        PuiTableColumnLabelComponent,
        PuiTableEmptyComponent,
        PuiTableLoadingComponent,
        PuiTableStatusComponent,
        PuiTablePaginationComponent,
        PuiTablePageSizeComponent,
        PuiTableRowActionTriggerDirective,
        PuiSelectionDirective,
        PuiSelectableDirective,
        PuiTableSelectionDirective,
        PuiTableSelectableDirective,
        PuiTableSelectionCheckboxComponent,
    ],
    host: {
        class: 'pui-data-table',
    },
})
export class PuiDataTableComponent<T = unknown> {
    readonly viewSource = inject(PuiTableViewSourceDirective<T>);

    /** Static/signal row array used when no `tableViewSource` is bound. */
    readonly data = input<readonly T[] | null | undefined>(undefined);

    /** Optional ordered list of column names to render. Defaults to all declared `puiTableColumnDef` children. */
    readonly columns = input<readonly string[] | undefined>(undefined);

    /** Tracking function for `@for` rows. */
    readonly trackBy = input<(index: number, item: T) => unknown>((_index, item) => item);

    /** Table layout mode: native HTML table (`'table'`, default) or CSS grid with subgrid rows (`'grid'`). */
    readonly layout = input<'table' | 'grid'>('table');

    /** Pins the header to the top of its scroll container. */
    readonly stickyHeader = input(false, { transform: booleanAttribute });

    /** Pins the footer to the bottom of its scroll container. */
    readonly stickyFooter = input(false, { transform: booleanAttribute });

    /** Shows pulse animation on the table while the view source is busy. */
    readonly showBusyAnimation = input(true, { transform: booleanAttribute });

    /** Optional caption text (overridden by `<ng-template puiDataTableCaption>`). */
    readonly caption = input<string | undefined>(undefined);

    /** Custom empty-state message (set to `''` to suppress the default empty row). */
    readonly noItemsMessage = input<string | undefined>(undefined);

    /** CSS classes applied to the inner `<table puiTable>` element. */
    readonly tableClass = input('w-full');

    /** Table-level sorting default for columns without an explicit `sortable` setting. */
    readonly sortable = input<boolean | undefined, unknown>(undefined, {
        transform: (value: unknown) => (value === undefined ? undefined : booleanAttribute(value)),
    });

    /** Active column name for standalone (non-`TableViewSource`) sorting. */
    readonly sortColumn = model<string | null>(null);

    /** Active sort direction for standalone (non-`TableViewSource`) sorting. */
    readonly sortDirection = model<OrderDirection | null>(null);

    /** Selection mode (`false` / `'disabled'`, `true` / `'single'`, or `'multi'`). */
    readonly selectable = input<PuiSelectionMode | boolean>(false);

    /** Whether to render a leading selection checkbox column (defaults to `true` in `'multi'` mode). */
    readonly showSelectionCheckboxes = input<boolean | undefined, unknown>(undefined, {
        transform: (value: unknown) => (value === undefined ? undefined : booleanAttribute(value)),
    });

    /** Whether clicking / Enter / Space on rows toggles selection (defaults to `!showSelectionColumn()`). */
    readonly useClickableRows = input<boolean | undefined, unknown>(undefined, {
        transform: (value: unknown) => (value === undefined ? undefined : booleanAttribute(value)),
    });

    /** Key or function used to compare items across reloads (falls back to `SELECTION_CONFIG`). */
    readonly selectionComparisonKey = input<string | ((item: unknown) => unknown) | undefined>(undefined);

    /** Programmatic select-all input. */
    readonly selectAll = input<boolean | null | undefined>(undefined);

    /** Selected item in single selection mode. */
    readonly selectedItem = model<T | null | undefined>(undefined);

    /** Selected items in multi selection mode. */
    readonly selectedItems = model<T[] | null | undefined>(undefined);

    /** Emits when the user toggles select-all. */
    readonly selectAllChange = output<boolean>();

    /** Emits when items are individually toggled after a select-all/deselect-all action. */
    readonly selectAllIndeterminate = output<PuiSelectAllIndeterminateEvent<T>>();

    /** Renders a default `pui-table-pagination` bar when no custom pagination slot is projected. */
    readonly paginate = input(false, { transform: booleanAttribute });

    /** Page size passed to the default `pui-table-pagination` when `paginate` is enabled. */
    readonly pageSize = input<number | undefined>(undefined);

    /** Whether the default `pui-table-pagination` shows first/last page buttons. */
    readonly showFirstAndLastPageButton = input(false, { transform: booleanAttribute });

    /** Enables clicking a row to trigger its `[puiTableRowAction]` element. */
    readonly rowActionTrigger = input(false, { transform: booleanAttribute });

    /** Header text for the trailing actions column (when `<ng-template puiDataTableRowActions>` is provided). */
    readonly actionsLabel = input('');

    /** CSS grid track size for the trailing actions column. */
    readonly actionsSize = input<CssGridSize>('auto');

    // Content children & template slots
    protected readonly columnDefs = contentChildren(PuiTableColumnDefDirective);
    protected readonly toolbarSlot = contentChild(PuiDataTableToolbarDirective);
    protected readonly paginationSlot = contentChild(PuiDataTablePaginationDirective);
    protected readonly projectedPagination = contentChild(PuiTablePaginationComponent);
    protected readonly projectedInfiniteScroll = contentChild(PuiTablePaginationInfiniteScrollComponent);
    protected readonly footerSlot = contentChild(PuiDataTableFooterDirective);
    protected readonly captionDef = contentChild(PuiDataTableCaptionDefDirective);
    protected readonly emptyDef = contentChild(PuiDataTableEmptyDefDirective);
    protected readonly loadingDef = contentChild(PuiDataTableLoadingDefDirective);
    protected readonly statusDef = contentChild(PuiDataTableStatusDefDirective<T>);
    protected readonly rowActionsDef = contentChild(PuiDataTableRowActionsDefDirective<T>);
    protected readonly selectionHeaderDef = contentChild(PuiDataTableSelectionHeaderDefDirective<T>);
    protected readonly selectionCellDef = contentChild(PuiDataTableSelectionCellDefDirective<T>);

    protected readonly selectionDirective = viewChild(PuiSelectionDirective<T>);

    protected readonly hasViewSource = computed(() => this.viewSource.currentTableViewSource() !== null);

    protected readonly rows = computed<readonly T[]>(() => {
        if (this.hasViewSource()) {
            return this.viewSource.items();
        }
        return this.data() ?? [];
    });

    protected readonly displayedColumns = computed<PuiTableColumnDefDirective[]>(() => {
        const defs = this.columnDefs();
        const order = this.columns();
        if (!order) {
            return [...defs];
        }
        const byName = new Map(defs.map((d) => [d.name(), d]));
        const resolved: PuiTableColumnDefDirective[] = [];
        for (const name of order) {
            const def = byName.get(name);
            if (def) {
                resolved.push(def);
            }
        }
        return resolved;
    });

    protected readonly effectiveSelectionMode = computed<PuiSelectionMode>(() => {
        const sel = this.selectable();
        if (sel === true) {
            return 'single';
        }
        if (sel === false) {
            return 'disabled';
        }
        return sel;
    });

    protected readonly isSelectable = computed(() => this.effectiveSelectionMode() !== 'disabled');

    protected readonly showSelectionColumn = computed(() => {
        const mode = this.effectiveSelectionMode();
        if (mode === 'disabled') {
            return false;
        }
        return this.showSelectionCheckboxes() ?? mode === 'multi';
    });

    protected readonly resolvedUseClickableRows = computed<boolean | undefined>(() => {
        const explicit = this.useClickableRows();
        if (explicit !== undefined) {
            return explicit;
        }
        return this.showSelectionColumn() ? false : undefined;
    });

    protected readonly showLoading = computed(() => this.hasViewSource() && this.viewSource.busyAndNoItems());

    protected readonly showEmpty = computed(() => {
        if (this.noItemsMessage() === '') {
            return false;
        }
        if (this.hasViewSource()) {
            return this.viewSource.busy() === false && this.viewSource.noItems() === true;
        }
        return this.data() !== undefined && this.rows().length === 0;
    });

    protected readonly hasColumnFooter = computed(() => this.displayedColumns().some((c) => !!c.footerCellDef()));

    protected readonly hasCustomPagination = computed(
        () => !!(this.paginationSlot() || this.projectedPagination() || this.projectedInfiniteScroll()),
    );

    protected readonly showDefaultPagination = computed(() => this.paginate() && !this.hasCustomPagination());

    protected readonly hasFooterExtras = computed(
        () => this.hasCustomPagination() || this.showDefaultPagination() || !!this.footerSlot(),
    );

    protected readonly renderExtrasInTfoot = computed(() => this.layout() === 'grid' && this.stickyFooter());

    protected readonly hasTfoot = computed(
        () => this.hasColumnFooter() || (this.hasFooterExtras() && this.renderExtrasInTfoot()),
    );

    protected resolveColumnField(col: PuiTableColumnDefDirective): TableColumnItem<unknown> | undefined {
        const explicit = col.field();
        if (explicit) {
            return explicit;
        }
        const source = this.viewSource.currentTableViewSource();
        if (source) {
            const cols = source.columns as Record<string, TableColumnItem<unknown> | undefined>;
            return cols[col.name()];
        }
        return undefined;
    }

    protected isColumnSortable(col: PuiTableColumnDefDirective): boolean {
        const colSortable = col.sortable();
        if (colSortable !== undefined) {
            return colSortable;
        }
        const field = this.resolveColumnField(col);
        if (field && field.sortable !== undefined) {
            return !!field.sortable;
        }
        return this.sortable() ?? false;
    }

    protected readCellValue(item: T, columnName: string): unknown {
        if (item != null && typeof item === 'object' && columnName in item) {
            return (item as Record<string, unknown>)[columnName];
        }
        return '';
    }

    protected onStandaloneSort(columnName: string, direction: OrderDirection | null) {
        this.sortColumn.set(columnName);
        this.sortDirection.set(direction);
    }
}

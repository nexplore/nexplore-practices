import {
    booleanAttribute,
    Directive,
    effect,
    inject,
    input,
    ModelSignal,
    model,
    untracked,
    WritableSignal,
} from '@angular/core';
import { SELECTION_CONFIG } from '../../selection/selection.config';
import { COLUMN_PINNING } from '../core/features/column-pinning.feature';
import { COLUMN_SIZING } from '../core/features/column-sizing.feature';
import { COLUMN_VISIBILITY } from '../core/features/column-visibility.feature';
import { FILTERING } from '../core/features/filtering.feature';
import { PAGINATION } from '../core/features/pagination.feature';
import { SELECTION, TableSelectionMode } from '../core/features/selection.feature';
import { SORTING } from '../core/features/sorting.feature';
import {
    COLUMN_PINNING_STATE,
    COLUMN_SIZING_STATE,
    COLUMN_VISIBILITY_STATE,
    FILTER_STATE,
    PAGINATION_STATE,
    SELECTION_STATE,
    SORTING_STATE,
    TableColumnPinningState,
    TablePaginationState,
    TableSort,
} from '../core/table-state';
import { PuiTableHost } from '../table-host';

/**
 * Binds a two-way model to a slice of the table state: a value bound from outside replaces the slice, a change of
 * the slice (user interaction) updates the model and emits its change event. The initial slice value is not emitted.
 */
function bindModel<T>(bound: ModelSignal<T | undefined>, slice: WritableSignal<T>) {
    effect(() => {
        const value = bound();
        if (value !== undefined) untracked(() => slice.set(value));
    });
    let first = true;
    effect(() => {
        const value = slice();
        untracked(() => {
            if (first) {
                first = false;
                return;
            }
            if (bound() !== value) bound.set(value);
        });
    });
}

/**
 * The sort model of the table: `[(puiSorting)]="sort"` (`{ id, direction }[]`). `multiSort` lets Shift+click add
 * columns to the sort. Sortable columns sort without this directive; use it to read, set or persist the sort.
 */
@Directive({ selector: '[puiSorting]', exportAs: 'puiSorting' })
export class PuiSortingDirective {
    readonly sorting = inject(PuiTableHost).core.use(SORTING);
    readonly puiSorting = model<readonly TableSort[] | undefined>(undefined);
    readonly multiSort = input(false, { transform: booleanAttribute });

    constructor() {
        bindModel(this.puiSorting, inject(PuiTableHost).core.state(SORTING_STATE));
        effect(() => this.sorting.multi.set(this.multiSort()));
    }
}

/**
 * Row selection: `puiSelection="multi"` (or `"single"`) with `[(selected)]` (array of items). Items are compared by
 * `comparisonKey` (property name or function, default `SELECTION_CONFIG` or the item itself). Rows toggle on click
 * and Space; add `pui-selection-column` for checkboxes and "select all".
 */
@Directive({ selector: 'pui-table[puiSelection], pui-grid-table[puiSelection]', exportAs: 'puiSelection' })
export class PuiTableSelectionDirective<TData = any> {
    private readonly _config = inject(SELECTION_CONFIG, { optional: true });
    readonly selection = inject(PuiTableHost).core.use(SELECTION);

    readonly puiSelection = input<TableSelectionMode, TableSelectionMode | '' | null | undefined>('multi', {
        transform: (mode) => (mode === 'single' ? 'single' : 'multi'),
    });
    readonly selected = model<readonly TData[] | undefined>(undefined);
    readonly comparisonKey = input<string | ((item: TData) => unknown) | undefined>(undefined);

    constructor() {
        bindModel(this.selected, inject(PuiTableHost).core.state(SELECTION_STATE) as WritableSignal<readonly TData[]>);
        effect(() => this.selection.mode.set(this.puiSelection()));
        effect(() => {
            const key = this.comparisonKey();
            const compare =
                typeof key === 'function'
                    ? (item: unknown) => key(item as TData)
                    : typeof key === 'string'
                      ? (item: unknown) => (item as Record<string, unknown> | null)?.[key] ?? item
                      : (this._config?.defaultSelectionComparisonKey ?? ((item: unknown) => item));
            this.selection.comparisonKey.set(compare);
        });
    }
}

/** The column widths set by resizing: `[(puiColumnSizing)]="widths"` (pixels by column id), e.g. to persist them. */
@Directive({ selector: '[puiColumnSizing]', exportAs: 'puiColumnSizing' })
export class PuiColumnSizingDirective {
    readonly sizing = inject(PuiTableHost).core.use(COLUMN_SIZING);
    readonly puiColumnSizing = model<Readonly<Record<string, number>> | undefined>(undefined);

    constructor() {
        bindModel(this.puiColumnSizing, inject(PuiTableHost).core.state(COLUMN_SIZING_STATE));
    }
}

/** The page: `[(puiPagination)]="{ pageIndex, pageSize }"`. Use with `pui-table-pagination`. */
@Directive({ selector: '[puiPagination]', exportAs: 'puiPagination' })
export class PuiPaginationDirective {
    readonly pagination = inject(PuiTableHost).core.use(PAGINATION);
    readonly puiPagination = model<TablePaginationState | undefined>(undefined);

    constructor() {
        bindModel(this.puiPagination, inject(PuiTableHost).core.state(PAGINATION_STATE));
    }
}

/** Visible columns: `[(puiColumnVisibility)]="{ city: false }"`. Use with `pui-column-visibility-menu`. */
@Directive({ selector: '[puiColumnVisibility]', exportAs: 'puiColumnVisibility' })
export class PuiColumnVisibilityDirective {
    readonly visibility = inject(PuiTableHost).core.use(COLUMN_VISIBILITY);
    readonly puiColumnVisibility = model<Readonly<Record<string, boolean>> | undefined>(undefined);

    constructor() {
        bindModel(this.puiColumnVisibility, inject(PuiTableHost).core.state(COLUMN_VISIBILITY_STATE));
    }
}

/** Pinned columns: `[(puiColumnPinning)]="{ name: 'start' }"`; overrides `pinned` of the columns. */
@Directive({ selector: '[puiColumnPinning]', exportAs: 'puiColumnPinning' })
export class PuiColumnPinningDirective {
    readonly pinning = inject(PuiTableHost).core.use(COLUMN_PINNING);
    readonly puiColumnPinning = model<TableColumnPinningState | undefined>(undefined);

    constructor() {
        bindModel(this.puiColumnPinning, inject(PuiTableHost).core.state(COLUMN_PINNING_STATE));
    }
}

/**
 * Filters: `[(puiGlobalFilter)]="search"` (text searched in all columns) and `[(puiColumnFilters)]="{ city: 'Bern' }"`.
 * `input[puiTableFilter]` and `[puiColumnFilter]` bind inputs without this directive.
 */
@Directive({ selector: '[puiGlobalFilter], [puiColumnFilters]', exportAs: 'puiFilter' })
export class PuiFilterDirective {
    private readonly _filterState = inject(PuiTableHost).core.state(FILTER_STATE);
    readonly filtering = inject(PuiTableHost).core.use(FILTERING);
    readonly puiGlobalFilter = model<string | undefined>(undefined);
    readonly puiColumnFilters = model<Readonly<Record<string, unknown>> | undefined>(undefined);

    constructor() {
        effect(() => {
            const global = this.puiGlobalFilter();
            const columns = this.puiColumnFilters();
            untracked(() =>
                this._filterState.update((state) => ({
                    global: global ?? state.global,
                    columns: columns ?? state.columns,
                })),
            );
        });
        let first = true;
        effect(() => {
            const state = this._filterState();
            untracked(() => {
                if (first) {
                    first = false;
                    return;
                }
                if (this.puiGlobalFilter() !== state.global) this.puiGlobalFilter.set(state.global);
                if (this.puiColumnFilters() !== state.columns) this.puiColumnFilters.set(state.columns);
            });
        });
    }
}

/** All table state directives */
export const PUI_TABLE_STATE = [
    PuiSortingDirective,
    PuiTableSelectionDirective,
    PuiColumnSizingDirective,
    PuiPaginationDirective,
    PuiColumnVisibilityDirective,
    PuiColumnPinningDirective,
    PuiFilterDirective,
] as const;

import { defineStateKey } from './table-feature';

export type TableSortDirection = 'asc' | 'desc';

export interface TableSort {
    readonly id: string;
    readonly direction: TableSortDirection;
}

export interface TableFilterState {
    /** Text the global filter searches for, empty for none */
    readonly global: string;
    /** Filter value per column id; `undefined`, `null` and `''` mean no filter */
    readonly columns: Readonly<Record<string, unknown>>;
}

export interface TablePaginationState {
    /** Current page, starting at 0 */
    readonly pageIndex: number;
    /** Rows per page, 0 disables pagination */
    readonly pageSize: number;
}

export interface TableColumnPinningState {
    /** Pinning per column id; a column without entry uses the `pinned` of its definition */
    readonly [columnId: string]: 'start' | 'end' | null;
}

/** Pipeline steps that an external data source (e.g. a server) performs itself instead of the table. */
export interface TableManualState {
    readonly filtering?: boolean;
    readonly sorting?: boolean;
    readonly pagination?: boolean;
}

/**
 * The state of a table, one slice per concern. Every slice is a signal owned by the core; features read and write
 * slices, never each other. Two-way bindings (e.g. `[(puiSorting)]`) bind these slices.
 */
export const SORTING_STATE = defineStateKey<readonly TableSort[]>('sorting', () => []);
export const FILTER_STATE = defineStateKey<TableFilterState>('filter', () => ({ global: '', columns: {} }));
export const PAGINATION_STATE = defineStateKey<TablePaginationState>('pagination', () => ({
    pageIndex: 0,
    pageSize: 0,
}));
/** Selected items (compared by the selection's comparison key) */
export const SELECTION_STATE = defineStateKey<readonly unknown[]>('selection', () => []);
/** Column widths in pixels set by resizing, by column id */
export const COLUMN_SIZING_STATE = defineStateKey<Readonly<Record<string, number>>>('columnSizing', () => ({}));
/** Visibility by column id; a column without entry is visible */
export const COLUMN_VISIBILITY_STATE = defineStateKey<Readonly<Record<string, boolean>>>(
    'columnVisibility',
    () => ({}),
);
export const COLUMN_PINNING_STATE = defineStateKey<TableColumnPinningState>('columnPinning', () => ({}));
/** Column ids in display order; empty keeps the order of the definitions. Columns missing here follow in order. */
export const COLUMN_ORDER_STATE = defineStateKey<readonly string[]>('columnOrder', () => []);
/** Total number of rows when a data source pages itself; `undefined` counts the rows of the table */
export const ROW_COUNT_STATE = defineStateKey<number | undefined>('rowCount', () => undefined);
export const MANUAL_STATE = defineStateKey<TableManualState>('manual', () => ({}));

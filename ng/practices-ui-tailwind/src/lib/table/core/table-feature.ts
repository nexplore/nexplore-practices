import type { CssGridSize } from '../table.types';
import type { TableCore } from './table-core';

/** One data row as the table sees it: the item, its stable id and its position in `data`. */
export interface TableRow<TData> {
    readonly id: unknown;
    readonly index: number;
    readonly item: TData;
}

/**
 * Definition of a column, registered by the column components (or directly for a headless table).
 *
 * Features read the fields they understand and ignore the others; a custom feature puts its own settings in `meta`.
 */
export interface TableColumnDef<TData = unknown> {
    readonly id: string;
    readonly label?: string;
    /** Track size of the column (grid tracks, `<col>` widths). Resizing overrides it with a pixel width. */
    readonly size?: CssGridSize;
    /** Smallest width in pixels a resize may set, default 48 */
    readonly minSize?: number;
    /** Largest width in pixels a resize may set */
    readonly maxSize?: number;
    readonly sortable?: boolean;
    /** Value the column is sorted by, default `item[id]` */
    readonly sortValue?: (item: TData) => unknown;
    readonly resizable?: boolean;
    /** Whether the column can be hidden in the column visibility menu, default true */
    readonly hideable?: boolean;
    /** Value the global filter searches, default `item[id]` */
    readonly filterValue?: (item: TData) => unknown;
    /** Matches an item against the filter value of this column, default: case-insensitive "contains" */
    readonly filterFn?: (item: TData, filter: unknown) => boolean;
    /** Initial pinning; the pinning state overrides it */
    readonly pinned?: 'start' | 'end' | null;
    readonly meta?: Readonly<Record<string, unknown>>;
}

/** A column as rendered: its definition plus what the column transforms added (e.g. pinning). */
export interface TableColumnModel<TData = unknown> {
    readonly id: string;
    readonly def: TableColumnDef<TData>;
    readonly pinned: 'start' | 'end' | null;
}

/** A named, typed slice of the table state. The core creates the slice on first use with `initial()`. */
export interface TableStateKey<T> {
    readonly name: string;
    readonly initial: () => T;
}

export function defineStateKey<T>(name: string, initial: () => T): TableStateKey<T> {
    return { name, initial };
}

/** Transforms the rows, e.g. filter, sort, paginate. Runs inside a `computed`: read signals to react to state. */
export type TableRowTransform<TData> = (rows: readonly TableRow<TData>[]) => readonly TableRow<TData>[];

/** Transforms the visible columns, e.g. hide or reorder them. Runs inside a `computed`. */
export type TableColumnTransform<TData> = (
    columns: readonly TableColumnModel<TData>[],
) => readonly TableColumnModel<TData>[];

/**
 * Pipeline stages of the built-in row transforms. Transforms run in ascending stage order, so a custom feature can
 * place itself in between (e.g. `ROW_STAGE.sort + 10` sees sorted, not yet paginated rows).
 */
export const ROW_STAGE = { filter: 100, sort: 200, paginate: 300 } as const;

/** Stages of the built-in column transforms. */
export const COLUMN_STAGE = { visibility: 100, pinning: 200 } as const;

/** What a feature gets to register itself with the core. */
export interface TableFeatureContext<TData> {
    readonly table: TableCore<TData>;
    /** Adds a row transform at the given stage. */
    addRowTransform(stage: number, transform: TableRowTransform<TData>): void;
    /** Adds a column transform at the given stage. */
    addColumnTransform(stage: number, transform: TableColumnTransform<TData>): void;
}

/**
 * A self-contained table feature: it creates its state slices, derived signals and commands in `setup` and returns
 * them as its API. Features never reference each other; they compose through the core's state slices and the
 * row/column pipelines. Built-in features use exactly this contract.
 *
 * ```ts
 * export const EXPANSION = defineTableFeature('expansion', ({ table }) => {
 *     const expanded = table.state(EXPANDED_STATE);
 *     return { isExpanded: (id: unknown) => expanded().includes(id), toggle: (id: unknown) => ... };
 * });
 * const expansion = table.use(EXPANSION);
 * ```
 */
export interface TableFeature<TApi> {
    readonly name: string;
    setup<TData>(context: TableFeatureContext<TData>): TApi;
}

export function defineTableFeature<TApi>(
    name: string,
    setup: <TData>(context: TableFeatureContext<TData>) => TApi,
): TableFeature<TApi> {
    return { name, setup };
}

/** Reads `item[key]` for plain objects, used as default sort / filter value. */
export function defaultColumnValue(item: unknown, columnId: string): unknown {
    return item !== null && typeof item === 'object' ? (item as Record<string, unknown>)[columnId] : undefined;
}

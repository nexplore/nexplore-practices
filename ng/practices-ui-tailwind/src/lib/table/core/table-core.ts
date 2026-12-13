import { computed, Signal, signal, WritableSignal } from '@angular/core';
import {
    TableColumnDef,
    TableColumnModel,
    TableColumnTransform,
    TableFeature,
    TableFeatureContext,
    TableRow,
    TableRowTransform,
    TableStateKey,
} from './table-feature';
import { COLUMN_ORDER_STATE, COLUMN_PINNING_STATE, MANUAL_STATE, TableManualState } from './table-state';

interface Staged<T> {
    readonly stage: number;
    readonly order: number;
    readonly transform: T;
}

interface PipelineStep<TData> {
    readonly stage: number;
    readonly rows: Signal<readonly TableRow<TData>[]>;
}

export interface TableCoreOptions<TData> {
    data?: readonly TData[];
    columns?: readonly TableColumnDef<TData>[];
    /** Stable id of a row, default its index */
    rowId?: (item: TData, index: number) => unknown;
}

/**
 * Headless table: signals for data, columns and state slices, plus the row and column pipelines that features plug
 * into. It knows no DOM and no Angular template; layouts and directives render and drive it.
 *
 * ```ts
 * const table = createTable({ data: people, columns: [{ id: 'name', sortable: true }] });
 * const sorting = table.use(SORTING);
 * sorting.toggle('name');
 * table.rows(); // sorted
 * ```
 */
export class TableCore<TData = unknown> {
    /** All items */
    readonly data: WritableSignal<readonly TData[]>;
    /** Column definitions in definition order */
    readonly columnDefs: WritableSignal<readonly TableColumnDef<TData>[]>;
    /** Whether a data source is loading */
    readonly busy = signal(false);
    readonly rowId: WritableSignal<(item: TData, index: number) => unknown>;

    private readonly _slices = new Map<string, WritableSignal<unknown>>();
    private readonly _features = new Map<string, unknown>();
    private readonly _featureNames = signal<ReadonlySet<string>>(new Set());
    private readonly _rowTransforms = signal<readonly Staged<TableRowTransform<TData>>[]>([]);
    private readonly _columnTransforms = signal<readonly Staged<TableColumnTransform<TData>>[]>([]);
    private _transformOrder = 0;

    /** Rows of `data`, before any transform */
    readonly coreRows = computed<readonly TableRow<TData>[]>(() => {
        const rowId = this.rowId();
        return this.data().map((item, index) => ({ id: rowId(item, index), index, item }));
    });

    private readonly _pipeline = computed(() => {
        const steps: PipelineStep<TData>[] = [];
        let previous: Signal<readonly TableRow<TData>[]> = this.coreRows;
        for (const { stage, transform } of sortStaged(this._rowTransforms())) {
            const input = previous;
            previous = computed(() => transform(input()));
            steps.push({ stage, rows: previous });
        }
        return { steps, rows: previous };
    });

    /** Rows after all transforms: what the table displays */
    readonly rows = computed(() => this._pipeline().rows());

    /** Column definitions in display order (`COLUMN_ORDER_STATE`), before the column transforms */
    readonly orderedColumns = computed<readonly TableColumnModel<TData>[]>(() => {
        const defs = this.columnDefs();
        const order = this.state(COLUMN_ORDER_STATE)();
        const pinning = this.state(COLUMN_PINNING_STATE)();
        const byId = new Map(defs.map((def) => [def.id, def]));
        const ordered = [
            ...order.map((id) => byId.get(id)).filter((def): def is TableColumnDef<TData> => !!def),
            ...defs.filter((def) => !order.includes(def.id)),
        ];
        return ordered.map((def) => ({
            id: def.id,
            def,
            pinned: def.id in pinning ? pinning[def.id] : (def.pinned ?? null),
        }));
    });

    /** Columns after all column transforms: what the table displays */
    readonly columns = computed(() =>
        sortStaged(this._columnTransforms()).reduce(
            (columns, { transform }) => transform(columns),
            this.orderedColumns(),
        ),
    );

    constructor(options: TableCoreOptions<TData> = {}) {
        this.data = signal(options.data ?? []);
        this.columnDefs = signal(options.columns ?? []);
        this.rowId = signal(options.rowId ?? ((_item: TData, index: number) => index));
    }

    /** The slice of the state for the key, created with the key's initial value on first use. */
    state<T>(key: TableStateKey<T>): WritableSignal<T> {
        let slice = this._slices.get(key.name);
        if (!slice) {
            slice = signal<unknown>(key.initial());
            this._slices.set(key.name, slice);
        }
        return slice as WritableSignal<T>;
    }

    /** Registers the feature (once per name) and returns its API. */
    use<TApi>(feature: TableFeature<TApi>): TApi {
        if (this._features.has(feature.name)) {
            return this._features.get(feature.name) as TApi;
        }
        const context: TableFeatureContext<TData> = {
            table: this,
            addRowTransform: (stage, transform) =>
                this._rowTransforms.update((list) => [...list, { stage, order: this._transformOrder++, transform }]),
            addColumnTransform: (stage, transform) =>
                this._columnTransforms.update((list) => [...list, { stage, order: this._transformOrder++, transform }]),
        };
        const api = feature.setup(context);
        this._features.set(feature.name, api);
        this._featureNames.update((names) => new Set([...names, feature.name]));
        return api;
    }

    /** Whether the feature is registered (reactive: layouts adapt when a feature is added). */
    has(feature: TableFeature<unknown>): boolean {
        return this._featureNames().has(feature.name);
    }

    /** The API of a registered feature, `undefined` if nobody registered it. */
    feature<TApi>(feature: TableFeature<TApi>): TApi | undefined {
        return this._features.get(feature.name) as TApi | undefined;
    }

    /** Rows after all transforms of stages below `stage`, e.g. `rowsBefore(ROW_STAGE.paginate)` = all filtered rows. */
    rowsBefore(stage: number): Signal<readonly TableRow<TData>[]> {
        return computed(() => {
            const steps = this._pipeline().steps.filter((step) => step.stage < stage);
            return steps.length ? steps[steps.length - 1].rows() : this.coreRows();
        });
    }

    /** Whether an external data source performs this pipeline step (then the feature only keeps the state). */
    isManual(step: keyof TableManualState): boolean {
        return !!this.state(MANUAL_STATE)()[step];
    }

    columnDef(id: string): TableColumnDef<TData> | undefined {
        return this.columnDefs().find((def) => def.id === id);
    }
}

export function createTable<TData>(options: TableCoreOptions<TData> = {}): TableCore<TData> {
    return new TableCore(options);
}

function sortStaged<T>(list: readonly Staged<T>[]): Staged<T>[] {
    return [...list].sort((a, b) => a.stage - b.stage || a.order - b.order);
}

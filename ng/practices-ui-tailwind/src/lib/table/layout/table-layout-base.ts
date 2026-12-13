import {
    computed,
    contentChild,
    contentChildren,
    DestroyRef,
    Directive,
    effect,
    ElementRef,
    inject,
    input,
    signal,
    untracked,
} from '@angular/core';
import { PuiRowClickDirective } from '../behaviors/row-click.directive';
import { PuiRowDetailDirective } from '../column/row-templates.directive';
import { PAGINATION } from '../core/features/pagination.feature';
import { SELECTION } from '../core/features/selection.feature';
import { TableRow } from '../core/table-feature';
import { createTable } from '../core/table-core';
import { ROW_COUNT_STATE } from '../core/table-state';
import { PuiColumnDefinition, PuiTableHost } from '../table-host';

/** A row the layout renders: a data row or the full-width detail row below it */
export interface PuiRenderRow<TData> {
    readonly kind: 'row' | 'detail';
    readonly key: string;
    readonly row: TableRow<TData>;
    /** `aria-rowindex` when only a part of the rows is rendered (pagination), otherwise `null` */
    readonly ariaRowIndex: number | null;
}

/**
 * What `pui-table` and `pui-grid-table` share: the core, data/column registration, column measurement for sticky
 * offsets and the list of rows to render. The layouts only differ in their DOM.
 */
@Directive()
export abstract class PuiTableLayoutBase<TData = any> extends PuiTableHost<TData> {
    readonly core = createTable<TData>();
    readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    private readonly _rowClick = inject(PuiRowClickDirective, { self: true, optional: true });

    /** The items; leave it unbound when a data source (e.g. `[puiTableViewSource]`) provides them */
    readonly data = input<readonly TData[] | null | undefined>(undefined);
    /** Stable id of an item, default its index; keeps rows (and their state) across data changes */
    readonly rowId = input<((item: TData, index: number) => unknown) | undefined>(undefined);
    /** Shows the loading state; a data source sets it itself */
    readonly busy = input<boolean | undefined>(undefined);
    /** Accessible name of the table */
    readonly label = input<string | undefined>(undefined);

    protected readonly definitions = contentChildren(PuiColumnDefinition, { descendants: true });
    protected readonly detail = contentChild(PuiRowDetailDirective, { descendants: true });

    private readonly _definitionsById = computed(
        () => new Map(this.definitions().map((definition) => [definition.def().id, definition])),
    );

    readonly selectable = computed(() => this.core.has(SELECTION));
    readonly multiselectable = computed(() => this.selectable() && this.core.use(SELECTION).mode() === 'multi');
    readonly interactive = computed(() => this.selectable() || !!this._rowClick);
    readonly hasFooter = computed(() =>
        this.core.columns().some((column) => !!this.columnDefinition(column.id)?.footerTemplate()),
    );

    /** Header rows before the data rows (for `aria-rowindex`) */
    protected abstract headerRowCount(): number;

    /** Total number of data rows when only a part is rendered (pagination), otherwise `null` */
    readonly totalRowCount = computed(() => {
        const rowCount = this.core.state(ROW_COUNT_STATE)();
        const total = rowCount ?? (this.core.has(PAGINATION) ? this.core.use(PAGINATION).rowCount() : null);
        return total !== null && total !== this.core.rows().length ? total : null;
    });

    readonly renderRows = computed<readonly PuiRenderRow<TData>[]>(() => {
        const detail = this.detail();
        const total = this.totalRowCount();
        const offset =
            total !== null && this.core.has(PAGINATION) ? Math.max(0, this.core.use(PAGINATION).firstRowIndex()) : 0;
        let ariaRowIndex = this.headerRowCount() + offset;
        const rows: PuiRenderRow<TData>[] = [];
        for (const row of this.core.rows()) {
            ariaRowIndex++;
            rows.push({
                kind: 'row',
                key: `r:${String(row.id)}`,
                row,
                ariaRowIndex: total !== null ? ariaRowIndex : null,
            });
            if (detail?.shows(row.item)) {
                ariaRowIndex++;
                rows.push({
                    kind: 'detail',
                    key: `d:${String(row.id)}`,
                    row,
                    ariaRowIndex: total !== null ? ariaRowIndex : null,
                });
            }
        }
        return rows;
    });

    /** `aria-rowcount` when only a part of the rows is rendered */
    readonly ariaRowCount = computed(() => {
        const total = this.totalRowCount();
        return total !== null ? total + this.headerRowCount() + (this.hasFooter() ? 1 : 0) : null;
    });

    private readonly _widths = signal<Readonly<Record<string, number>>>({});
    private readonly _availableWidth = signal(Infinity);
    readonly columnWidths = this._widths.asReadonly();
    private _observer: ResizeObserver | null = null;
    private readonly _observed = new Map<Element, string>();

    private readonly _sticky = computed(() => {
        const columns = this.core.columns();
        const widths = this._widths();
        const offsets = new Map<string, string>();
        const edges = new Set<string>();
        let start = 0;
        let lastStart: string | null = null;
        for (const column of columns) {
            if (column.pinned !== 'start') continue;
            offsets.set(column.id, `${start}px`);
            start += widths[column.id] ?? 0;
            lastStart = column.id;
        }
        let end = 0;
        let firstEnd: string | null = null;
        for (const column of [...columns].reverse()) {
            if (column.pinned !== 'end') continue;
            offsets.set(column.id, `${end}px`);
            end += widths[column.id] ?? 0;
            firstEnd = column.id;
        }
        if (lastStart) edges.add(lastStart);
        if (firstEnd) edges.add(firstEnd);
        if (start + end > this._availableWidth() / 2) offsets.clear();
        return { offsets, edges };
    });

    constructor() {
        super();
        effect(() => {
            const data = this.data();
            if (data !== undefined) untracked(() => this.core.data.set(data ?? []));
        });
        effect(() => {
            const rowId = this.rowId();
            if (rowId) untracked(() => this.core.rowId.set(rowId));
        });
        effect(() => {
            const busy = this.busy();
            if (busy !== undefined) untracked(() => this.core.busy.set(busy));
        });
        effect(() => {
            const defs = this.definitions().map((definition) => definition.def());
            untracked(() => this.core.columnDefs.set(defs));
        });
        inject(DestroyRef).onDestroy(() => this._observer?.disconnect());
    }

    columnDefinition(id: string): PuiColumnDefinition<TData> | undefined {
        return this._definitionsById().get(id) as PuiColumnDefinition<TData> | undefined;
    }

    observeColumnWidth(id: string, element: HTMLElement): () => void {
        if (typeof ResizeObserver === 'undefined') return () => undefined;
        this._observer ??= new ResizeObserver((entries) => {
            const next = { ...this._widths() };
            let changed = false;
            for (const entry of entries) {
                if (entry.target === this.element) {
                    this._availableWidth.set(entry.contentRect.width);
                    continue;
                }
                const columnId = this._observed.get(entry.target);
                if (!columnId) continue;
                const width = Math.round(
                    entry.borderBoxSize?.[0]?.inlineSize ?? entry.target.getBoundingClientRect().width,
                );
                if (next[columnId] !== width) {
                    next[columnId] = width;
                    changed = true;
                }
            }
            if (changed) this._widths.set(next);
        });
        if (!this._observed.size) this._observer.observe(this.element);
        this._observed.set(element, id);
        this._observer.observe(element);
        return () => {
            this._observer?.unobserve(element);
            this._observed.delete(element);
        };
    }

    stickyOffset(id: string): string | null {
        return this._sticky().offsets.get(id) ?? null;
    }

    isPinnedEdge(id: string): boolean {
        return this._sticky().edges.has(id);
    }
}

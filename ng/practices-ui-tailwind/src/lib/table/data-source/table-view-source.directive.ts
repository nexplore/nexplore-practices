import { DestroyRef, Directive, effect, inject, input, signal, untracked } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { OrderDirection, StatusProgressOptions, StatusService } from '@nexplore/practices-ui';
import { EMPTY, switchMap } from 'rxjs';
import { PuiInfiniteScrollDirective } from '../behaviors/infinite-scroll.directive';
import { PAGINATION } from '../core/features/pagination.feature';
import { MANUAL_STATE, PAGINATION_STATE, ROW_COUNT_STATE, SORTING_STATE, TableSort } from '../core/table-state';
import { TableViewSource } from '../table-view-source';
import { PuiTableHost } from '../table-host';

/**
 * Feeds a table from a `TableViewSource` (server-side data): the source provides the rows, the loading state and the
 * total, and the table's sorting and pagination are performed by the source. Filter through the source's `filter()`.
 *
 * ```html
 * <pui-table [puiTableViewSource]="source">
 *     <pui-column name="name" sortable />
 *     <pui-table-pagination />
 * </pui-table>
 * ```
 *
 * A view source sorts by one column: the first column of the sort is sent.
 */
@Directive({
    selector: '[puiTableViewSource]',
    exportAs: 'puiTableViewSource',
})
export class PuiTableViewSourceDirective<TData = any> {
    private readonly _host = inject<PuiTableHost<TData>>(PuiTableHost);
    private readonly _statusService = inject(StatusService);
    private readonly _destroyRef = inject(DestroyRef);
    private readonly _infinite = inject(PuiInfiniteScrollDirective, { self: true, optional: true });
    private readonly _sourceBusy = signal(false);
    private readonly _loadingMore = signal(false);

    readonly tableViewSource = input<TableViewSource<TData> | null | undefined>(null, {
        alias: 'puiTableViewSource',
    });

    /** Options for the status service, specifying how the view source is registered */
    readonly statusOptions = input<StatusProgressOptions | null | undefined>(null);

    constructor() {
        const core = this._host.core;
        core.state(MANUAL_STATE).set({ sorting: true, pagination: true, filtering: true });

        const source$ = toObservable(this.tableViewSource);
        source$
            .pipe(
                switchMap((source) => (source ? source.pageData$ : EMPTY)),
                takeUntilDestroyed(),
            )
            .subscribe((data) => core.data.set(data ?? []));
        source$
            .pipe(
                switchMap((source) => (source ? source.busy$ : EMPTY)),
                takeUntilDestroyed(),
            )
            .subscribe((busy) => this._sourceBusy.set(busy));
        source$
            .pipe(
                switchMap((source) => (source ? source.page$ : EMPTY)),
                takeUntilDestroyed(),
            )
            .subscribe((page) => core.state(ROW_COUNT_STATE).set(page?.total ?? undefined));
        // Sort indicated by the source (e.g. default ordering) shown in the headers
        source$
            .pipe(
                switchMap((source) => (source ? source.columnsArray$ : EMPTY)),
                takeUntilDestroyed(),
            )
            .subscribe((columns) => {
                const sorted = columns.find((column) => column.sortDir != null);
                const next: TableSort[] = sorted?.fieldName
                    ? [
                          {
                              id: String(sorted.fieldName),
                              direction: sorted.sortDir === OrderDirection.Desc ? 'desc' : 'asc',
                          },
                      ]
                    : [];
                const current = core.state(SORTING_STATE)();
                if (!sameSort(current, next)) core.state(SORTING_STATE).set(next);
            });

        effect(() => core.busy.set(this._sourceBusy() || this._loadingMore()));

        // Table sort -> source
        effect(() => {
            const sort = core.state(SORTING_STATE)();
            const source = this.tableViewSource();
            if (!source) return;
            untracked(() => {
                const first = sort[0];
                const sortedColumn = source.columnsArray.find((column) => column.sortDir != null);
                if (first) {
                    const direction = first.direction === 'desc' ? OrderDirection.Desc : OrderDirection.Asc;
                    if (String(sortedColumn?.fieldName) !== first.id || sortedColumn?.sortDir !== direction) {
                        source.patchColumn(first.id, { sortable: true, sortDir: direction });
                        if (core.has(PAGINATION)) core.use(PAGINATION).setPage(0);
                    }
                } else if (sortedColumn) {
                    source.patchColumn(sortedColumn, { sortDir: null });
                }
            });
        });

        // Table page -> source (paginated mode)
        effect(() => {
            const source = this.tableViewSource();
            const { pageIndex, pageSize } = core.state(PAGINATION_STATE)();
            if (!source || this._infinite || !core.has(PAGINATION) || !pageSize) return;
            untracked(() => {
                const params = source.getQueryParams();
                if (params?.skip !== pageIndex * pageSize || params?.take !== pageSize) {
                    source.page(pageIndex * pageSize, pageSize);
                }
            });
        });

        // Infinite scrolling: first page, then the next pages on demand
        if (this._infinite) {
            const infinite = this._infinite;
            effect(() => {
                const source = this.tableViewSource();
                if (source) untracked(() => source.page(0, infinite.pageSize()));
            });
            infinite.loadMore.subscribe(({ skip, take }) => this._loadMore(skip, take));
        }

        effect((onCleanup) => {
            const source = this.tableViewSource();
            const options = this.statusOptions() ?? undefined;
            if (source) {
                const subscription = untracked(() => this._statusService.subscribeToListViewSource(source, options));
                onCleanup(() => subscription.unsubscribe());
            }
        });
    }

    private _loadMore(skip: number, take: number) {
        const source = this.tableViewSource();
        if (!source || this._loadingMore()) return;
        const total = this._host.core.state(ROW_COUNT_STATE)() ?? 0;
        this._loadingMore.set(true);
        source
            .prefetchNextPage(skip, take, skip + take >= total)
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe({
                next: () => this._loadingMore.set(false),
                complete: () => this._loadingMore.set(false),
                error: () => this._loadingMore.set(false),
            });
    }
}

function sameSort(a: readonly TableSort[], b: readonly TableSort[]) {
    return (
        a.length === b.length &&
        a.every((sort, index) => sort.id === b[index].id && sort.direction === b[index].direction)
    );
}

import {
    afterNextRender,
    computed,
    DestroyRef,
    Directive,
    effect,
    inject,
    input,
    numberAttribute,
    output,
    Renderer2,
    signal,
    untracked,
} from '@angular/core';
import { DEFAULT_PAGE_SIZE } from '../pagination/config';
import { ROW_COUNT_STATE } from '../core/table-state';
import { PuiTableHost } from '../table-host';

export interface PuiLoadMoreEvent {
    /** Number of rows loaded so far */
    readonly skip: number;
    /** Number of rows to load */
    readonly take: number;
}

const pageSizeAttribute = (value: unknown) =>
    value === '' || value === undefined || value === null ? DEFAULT_PAGE_SIZE : numberAttribute(value);

/**
 * Loads more rows when the end of the table scrolls into view. With `[puiTableViewSource]` the next page is fetched
 * from the view source; otherwise handle `(loadMore)`, append the rows to `data` and bind `[hasMore]`.
 *
 * ```html
 * <pui-table [puiTableViewSource]="source" puiInfiniteScroll="30">...</pui-table>
 * <pui-table [data]="rows()" [busy]="loading()" puiInfiniteScroll [hasMore]="hasMore()" (loadMore)="load($event)">
 * ```
 */
@Directive({
    selector: '[puiInfiniteScroll]',
    exportAs: 'puiInfiniteScroll',
})
export class PuiInfiniteScrollDirective {
    private readonly _host = inject(PuiTableHost);
    private readonly _renderer = inject(Renderer2);
    private readonly _intersecting = signal(false);

    /** Rows per load, default `DEFAULT_PAGE_SIZE` */
    readonly pageSize = input(DEFAULT_PAGE_SIZE, { alias: 'puiInfiniteScroll', transform: pageSizeAttribute });
    /** Whether more rows can be loaded; default: fewer rows than the row count of the data source */
    readonly hasMore = input<boolean | undefined>(undefined);

    readonly loadMore = output<PuiLoadMoreEvent>();

    readonly canLoadMore = computed(() => {
        const hasMore = this.hasMore();
        if (hasMore !== undefined) return hasMore;
        const rowCount = this._host.core.state(ROW_COUNT_STATE)();
        return rowCount !== undefined && this._host.core.data().length < rowCount;
    });

    constructor() {
        effect(() => {
            if (this._intersecting() && !this._host.core.busy() && this.canLoadMore()) {
                untracked(() => this.loadMore.emit({ skip: this._host.core.data().length, take: this.pageSize() }));
            }
        });

        const destroyRef = inject(DestroyRef);
        afterNextRender(() => {
            if (typeof IntersectionObserver === 'undefined') return;
            const sentinel = this._renderer.createElement('div') as HTMLElement;
            this._renderer.addClass(sentinel, 'pui-table-infinite-scroll-sentinel');
            this._renderer.setAttribute(sentinel, 'aria-hidden', 'true');
            const viewport = this._host.element.querySelector(':scope > [data-table-scroll]');
            this._renderer.appendChild(viewport ?? this._host.element, sentinel);
            const observer = new IntersectionObserver(([entry]) => this._intersecting.set(entry.isIntersecting));
            observer.observe(sentinel);
            destroyRef.onDestroy(() => {
                observer.disconnect();
                sentinel.remove();
            });
        });
    }
}

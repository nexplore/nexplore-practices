import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    effect,
    ElementRef,
    inject,
    input,
    signal,
    untracked,
    viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslateModule } from '@ngx-translate/core';
import { EMPTY, switchMap } from 'rxjs';
import { PuiIconSpinnerComponent } from '../../icons/icon-spinner.component';
import { DEFAULT_PAGE_SIZE } from '../pagination/config';
import { PuiTableComponent } from '../table.component';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-table-pagination-infinite-scroll',
    templateUrl: './table-pagination-infinite-scroll.component.html',
    imports: [TranslateModule, PuiIconSpinnerComponent],
})
export class PuiTablePaginationInfiniteScrollComponent {
    private readonly _table = inject(PuiTableComponent);
    private readonly _destroyRef = inject(DestroyRef);

    readonly pageSize = input<number>(DEFAULT_PAGE_SIZE);

    private readonly _marker = viewChild.required<ElementRef<HTMLSpanElement>>('scrollingAnchor');

    private _totalCount = 0;
    private _currentDataLength = 0;

    private readonly _intersecting = signal(false);
    private readonly _busy = signal(true);
    private readonly _busyCount = signal(0);
    private readonly _hasMoreData = signal(true);
    private readonly _hasPagedOnce = signal(false);

    /** Whether a next page is currently being loaded */
    readonly loading = computed(() => this._busyCount() > 0);

    readonly noMoreData = computed(() => this._hasPagedOnce() && !this._hasMoreData());

    readonly tableNoItems = this._table.noItems;

    constructor() {
        // Reset the prefetched data whenever the view source loads a page (e.g. when the query params are updated)
        this._table.currentTableViewSource$
            .pipe(
                switchMap((viewSource) => viewSource?.page$ ?? EMPTY),
                takeUntilDestroyed(),
            )
            .subscribe((page) => {
                this._totalCount = page.total ?? 0;
                this._currentDataLength = page.data.length;
                if (this._currentDataLength < this._totalCount) {
                    this._loadNextPage();
                    this._hasPagedOnce.set(true);
                } else {
                    this._busy.set(false);
                    this._busyCount.update((count) => Math.max(0, count - 1));
                }
            });

        // Load the next page when the end of the table is scrolled into view
        effect(() => {
            if (this._intersecting() && !this._busy() && this._hasMoreData()) {
                untracked(() => {
                    if (this._currentDataLength < this._totalCount) {
                        this._currentDataLength += this.pageSize();
                        this._loadNextPage();
                    }
                });
            }
        });

        afterNextRender(() => {
            if (typeof IntersectionObserver === 'undefined') {
                return;
            }

            const observer = new IntersectionObserver(([entry]) => this._intersecting.set(entry.isIntersecting));
            observer.observe(this._marker().nativeElement);
            this._destroyRef.onDestroy(() => observer.disconnect());
        });
    }

    private _loadNextPage() {
        const tableViewSource = this._table.currentTableViewSource();
        if (!tableViewSource) {
            return;
        }

        const skip = this._currentDataLength;
        const take = this.pageSize();
        const isLastFetch = skip + take >= this._totalCount;

        this._busy.set(true);
        this._busyCount.update((count) => count + 1);
        this._hasMoreData.set(!isLastFetch);

        tableViewSource
            .prefetchNextPage(skip, take, isLastFetch)
            .pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe(() => {
                this._busy.set(false);
                this._busyCount.update((count) => Math.max(0, count - 1));
            });
    }
}

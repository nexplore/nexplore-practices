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
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { TranslateModule } from '@ngx-translate/core';
import { EMPTY, switchMap } from 'rxjs';
import { PuiIconSpinnerComponent } from '../../icons/icon-spinner.component';
import { PuiTableViewSourceDirective } from '../data-source/table-view-source.directive';
import { DEFAULT_PAGE_SIZE } from '../pagination/config';
import { TableViewSource } from '../table-view-source';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-table-pagination-infinite-scroll',
    templateUrl: './table-pagination-infinite-scroll.component.html',
    imports: [TranslateModule, PuiIconSpinnerComponent],
    host: { class: 'pui-table-pagination-infinite-scroll' },
})
export class PuiTablePaginationInfiniteScrollComponent {
    private readonly _viewSourceDirective = inject(PuiTableViewSourceDirective, { optional: true });
    private readonly _destroyRef = inject(DestroyRef);

    /** Optional explicit view source when not placed inside a `[puiTableViewSource]` host. */
    readonly tableViewSource = input<TableViewSource<any> | null | undefined>(undefined);

    readonly pageSize = input<number>(DEFAULT_PAGE_SIZE);

    private readonly _marker = viewChild.required<ElementRef<HTMLSpanElement>>('scrollingAnchor');

    private _totalCount = 0;
    private _currentDataLength = 0;

    private readonly _intersecting = signal(false);
    private readonly _busy = signal(true);
    private readonly _busyCount = signal(0);
    private readonly _hasMoreData = signal(true);
    private readonly _hasPagedOnce = signal(false);

    private readonly _effectiveViewSource = computed(
        () => this.tableViewSource() ?? this._viewSourceDirective?.currentTableViewSource() ?? null,
    );

    /** Whether a next page is currently being loaded */
    readonly loading = computed(() => this._busyCount() > 0);

    readonly noMoreData = computed(() => this._hasPagedOnce() && !this._hasMoreData());

    readonly tableNoItems = computed(() => {
        if (this._viewSourceDirective) {
            return this._viewSourceDirective.noItems();
        }
        return this._hasPagedOnce() && this._totalCount === 0;
    });

    constructor() {
        toObservable(this._effectiveViewSource)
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
        const tableViewSource = this._effectiveViewSource();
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

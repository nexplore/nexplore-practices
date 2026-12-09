import { AsyncPipe } from '@angular/common';
import {
    ChangeDetectionStrategy,
    AfterViewInit,
    Component,
    ElementRef,
    OnDestroy,
    OnInit,
    inject,
    input,
    viewChild,
} from '@angular/core';
import { DestroyService } from '@nexplore/practices-ui';
import { TranslateModule } from '@ngx-translate/core';
import { BehaviorSubject, combineLatest, map, takeUntil, tap } from 'rxjs';
import { PuiIconSpinnerComponent } from '../../icons/icon-spinner.component';
import { DEFAULT_PAGE_SIZE } from '../pagination/config';
import { PuiTableComponent } from '../table.component';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-table-pagination-infinite-scroll',
    templateUrl: './table-pagination-infinite-scroll.component.html',
    imports: [AsyncPipe, TranslateModule, PuiIconSpinnerComponent],
    providers: [DestroyService],
})
export class PuiTablePaginationInfiniteScrollComponent implements OnInit, AfterViewInit, OnDestroy {
    private _table = inject(PuiTableComponent);
    private _destroy$ = inject(DestroyService);

    readonly pageSize = input<number>(DEFAULT_PAGE_SIZE);

    private _totalCount = 0;

    private readonly _marker = viewChild.required<ElementRef<HTMLSpanElement>>('scrollingAnchor');

    private _observer: IntersectionObserver | null = null; // will trigger reload on the end of the page
    private _intersectionSubject = new BehaviorSubject<boolean>(false);
    private _currentDataLength = 0;

    private busySubject = new BehaviorSubject(true);
    private busyCountSubject = new BehaviorSubject(0);
    private hasMoreDataSubject = new BehaviorSubject(true);
    private hasPagedOnceSubject = new BehaviorSubject(false);

    readonly busy$ = this.busySubject.asObservable();
    readonly busyCount$ = this.busyCountSubject.asObservable();
    readonly noMoreData$ = combineLatest([this.hasMoreDataSubject, this.hasPagedOnceSubject]).pipe(
        map(([hasMoreData, hasPagedOnce]) => hasPagedOnce && !hasMoreData),
    );

    readonly tableNoItems$ = this._table.noItems$;

    ngOnInit() {
        // Hook up with view source -> to reset prefetched in case the params get updated.
        const tableViewSource = this._table.currentTableViewSource;
        if (!tableViewSource) {
            throw new Error(
                'pui-table-pagination-infinite-scroll requires a tableViewSource to be set on the pui-table',
            );
        }

        const _pageSub = tableViewSource.page$.pipe(takeUntil(this._destroy$)).subscribe((page) => {
            this._totalCount = page.total ?? 0;
            this._currentDataLength = page.data.length;
            if (this._currentDataLength < this._totalCount) {
                this.loadNextPage();
                this.hasPagedOnceSubject.next(true);
            } else {
                this.busySubject.next(false);
                this.busyCountSubject.next(this.busyCountSubject.value - 1);
            }
        });

        // register Observer
        this._observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                this._intersectionSubject.next(true);
            } else {
                this._intersectionSubject.next(false);
            }
        });

        const _intersectionSub = combineLatest([this._intersectionSubject, this.busySubject])
            .pipe(
                tap(([isIntesecting, isBusy]) => {
                    if (isIntesecting && !isBusy && this.hasMoreDataSubject.value) {
                        if (this._currentDataLength < this._totalCount) {
                            this._currentDataLength += this.pageSize();
                            this.loadNextPage();
                        }
                    }
                }),
                takeUntil(this._destroy$),
            )
            .subscribe();
    }

    ngAfterViewInit(): void {
        this._observer?.observe(this._marker().nativeElement);
    }

    ngOnDestroy(): void {
        this._observer?.disconnect();
    }

    private loadNextPage() {
        this.busySubject.next(true);
        this.busyCountSubject.next(this.busyCountSubject.value + 1);
        const skip = this._currentDataLength;
        const take = this.pageSize();
        const isLastFetch = skip + take >= this._totalCount;

        if (isLastFetch) {
            this.hasMoreDataSubject.next(false);
        } else {
            this.hasMoreDataSubject.next(true);
        }

        const tableViewSource = this._table.currentTableViewSource;
        if (!tableViewSource) {
            return;
        }

        const _prefetchSub = tableViewSource.prefetchNextPage(skip, take, isLastFetch).subscribe(() => {
            this.busySubject.next(false);
            this.busyCountSubject.next(this.busyCountSubject.value - 1);
        });
    }
}

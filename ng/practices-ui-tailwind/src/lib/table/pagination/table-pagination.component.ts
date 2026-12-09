/*
 * Copyright (c) 2016-2023 VMware, Inc. All Rights Reserved.
 * This software is released under MIT license.
 * The full license information can be found in LICENSE in the root directory of https://github.com/vmware-clarity/ng-clarity.
 */

import {
    ChangeDetectionStrategy,
    booleanAttribute,
    ChangeDetectorRef,
    Component,
    contentChild,
    effect,
    ElementRef,
    HostBinding,
    inject,
    input,
    OnDestroy,
    OnInit,
    output,
    untracked,
    viewChild,
} from '@angular/core';
import { DestroyService } from '@nexplore/practices-ui';
import { TranslateModule } from '@ngx-translate/core';
import { combineLatest, merge, Observable, startWith, Subscription, switchMap, takeUntil, tap } from 'rxjs';

import { PuiIconArrowEndComponent } from '../../icons/icon-arrow-end.component';
import { PuiIconArrowSlidingComponent } from '../../icons/icon-arrow-sliding.component';
import { PuiTableComponent } from '../table.component';
import { DEFAULT_PAGE_SIZE } from './config';
import { PageService } from './page.service';
import { PuiTablePageSizeComponent } from './table-page-size.component';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-table-pagination',
    templateUrl: './table-pagination.component.html',
    providers: [DestroyService],
    imports: [TranslateModule, PuiIconArrowEndComponent, PuiIconArrowSlidingComponent],
})
export class PuiTablePaginationComponent implements OnDestroy, OnInit {
    private _table = inject(PuiTableComponent);
    private _destroy$ = inject(DestroyService);
    private _changeDetectorRef = inject(ChangeDetectorRef);
    page = inject(PageService);

    /**
     * Subscription to the page service changes
     */
    private _pageSubscription: Subscription | null = null;

    @HostBinding('class')
    className = 'flex justify-between';

    readonly _pageSizeComponent = contentChild(PuiTablePageSizeComponent);
    readonly currentPageInputRef = viewChild<ElementRef<HTMLInputElement>>('currentPageInput');

    readonly commonStringsKeys = {
        firstPage: 'Practices.Labels_Table_FirstPage',
        lastPage: 'Practices.Labels_Table_LastPage',
        nextPage: 'Practices.Labels_Table_NextPage',
        previousPage: 'Practices.Labels_Table_PreviousPage',
        currentPage: 'Practices.Labels_Table_CurrentPage',
        totalPages: 'Practices.Labels_Table_TotalPage',
        of: 'Practices.Labels_Table_Of',
    };

    readonly disableCurrentPageInput = input(false, { transform: booleanAttribute });

    /**
     * Page size
     */
    readonly pageSize = input<number | string | undefined>(undefined);

    /**
     * Total items (needed to guess the last page)
     */
    readonly totalItems = input<number | string | undefined>(undefined);

    /**
     * Last page
     */
    readonly lastPage = input<number | string | undefined>(undefined);

    /**
     * Current page
     */
    readonly currentPage = input<number | string | undefined>(undefined);

    readonly showFirstAndLastPageButton = input(false);

    readonly currentPageChange = output<number>();

    constructor() {
        // Notice: the initial values are applied in ngOnInit, the effects only take care of subsequent changes
        this._applyOnChange(this.pageSize, (size) => this._applyPageSize(size));
        this._applyOnChange(this.totalItems, (total) => this._applyTotalItems(total));
        this._applyOnChange(this.lastPage, (last) => this._applyLastPage(last));
        this._applyOnChange(this.currentPage, (current) => this._applyCurrentPage(current));
    }

    /*
     * Subscription to the Page service for page changes.
     * Note: this only emits after the datagrid is initialized/stabalized and the page changes.
     */
    ngOnInit() {
        // Apply the initial input values, before hooking up with the view source
        this._applyPageSize(this.pageSize());
        this._applyTotalItems(this.totalItems());
        this._applyLastPage(this.lastPage());
        this._applyCurrentPage(this.currentPage());

        // Hook up with view source
        const _tableViewSourceSub = this._table.tableViewSource$
            .pipe(
                switchMap((viewSource) =>
                    merge(
                        new Observable(() =>
                            combineLatest([
                                this.page.change.pipe(
                                    startWith(this.page.current),
                                    tap((page) => this._table.triggerInteractionEvent({ type: 'page', number: page })),
                                ),
                                this.page.sizeChange.pipe(
                                    startWith(this.page.size),
                                    tap((size) =>
                                        this._table.triggerInteractionEvent({ type: 'page-size', number: size }),
                                    ),
                                ),
                            ]).subscribe(([page, size]) => {
                                viewSource.page((page - 1) * size, size);
                            }),
                        ),
                        new Observable(() =>
                            viewSource.page$.subscribe((page) => {
                                this.page.totalItems = page.total;
                                this._changeDetectorRef.markForCheck();
                            }),
                        ),
                        new Observable(() =>
                            viewSource.queryParams$.subscribe((params) => {
                                if (!params || !params.take) {
                                    // Initially, the take param is always zero, as this is a invalid value, we ignore it.
                                    return;
                                }

                                // Update the ui, when the view source is programmatically changed
                                if (params.take !== this.page.size) {
                                    this.page.size = params.take;
                                }

                                if (
                                    params.skip !== undefined &&
                                    params.skip !== (this.page.current - 1) * this.page.size
                                ) {
                                    this.page.current = Math.floor((params.skip as number) / this.page.size) + 1;
                                }
                            }),
                        ),
                    ),
                ),
                takeUntil(this._destroy$),
            )
            .subscribe();

        /*
         * Default page size.
         * The reason we set it here and not in the provider itself is because
         * we don't want pagination if this component isn't present in the datagrid.
         */
        if (!this.page.size) {
            this.page.size = DEFAULT_PAGE_SIZE;
        }
        this._pageSubscription = this.page.change.subscribe((current) => this.currentPageChange.emit(current));

        // The page state lives in the (non-reactive) PageService, make sure the view reflects its changes
        merge(this.page.change, this.page.sizeChange)
            .pipe(takeUntil(this._destroy$))
            .subscribe(() => this._changeDetectorRef.markForCheck());
    }

    ngOnDestroy() {
        this.page.resetPageSize(true);
        if (this._pageSubscription) {
            this._pageSubscription.unsubscribe();
        }
    }

    private _applyOnChange<T>(value: () => T, apply: (value: T) => void) {
        let isFirstRun = true;
        effect(() => {
            const v = value();
            if (isFirstRun) {
                isFirstRun = false;
                return;
            }
            untracked(() => apply(v));
        });
    }

    private _applyPageSize(size: number | string | undefined) {
        if (typeof size === 'number') {
            this.page.size = size;
        }
    }

    private _applyTotalItems(total: number | string | undefined) {
        if (typeof total === 'number') {
            this.page.totalItems = total;
        }
    }

    private _applyLastPage(last: number | string | undefined) {
        if (typeof last === 'number') {
            this.page.last = last;
        }
    }

    private _applyCurrentPage(page: number | string | undefined) {
        if (typeof page === 'number') {
            this.page.current = page;
        }
    }

    /**
     * Moves to the previous page if it exists
     */
    previous() {
        this.page.previous();
    }

    /**
     * Moves to the next page if it exists
     */
    next() {
        this.page.next();
    }

    /**
     * Index of the first item displayed on the current page, starting at 0, -1 if none displayed
     */
    get firstItem(): number {
        return this.page.firstItem;
    }

    /**
     * Index of the last item displayed on the current page, starting at 0, -1 if none displayed
     */
    get lastItem(): number {
        return this.page.lastItem;
    }

    /**
     * Conditionally adds page numbers before and after the current page
     */
    get middlePages(): number[] {
        const middlePages: number[] = [];
        if (this.page.current > 1) {
            middlePages.push(this.page.current - 1);
        }
        middlePages.push(this.page.current);
        if (this.page.current < this.page.last) {
            middlePages.push(this.page.current + 1);
        }
        return middlePages;
    }

    /**
     * We only update the pagination's current page on blur of the input field, or
     * when they press enter.
     */
    updateCurrentPage(event: Event): void {
        const target = event.target as HTMLInputElement | null;
        const parsed = target ? parseInt(target.value) : NaN;

        // if the input value, is not a number, we don't update the page
        if (!isNaN(parsed)) {
            if (parsed < 1) {
                this.page.current = 1;
            } else if (parsed > this.page.last) {
                this.page.current = this.page.last;
            } else {
                this.page.current = parsed;
            }
        }

        /**
         * Set the input's value to the new current page. This is needed because the code
         * above may have changed the value from what the user entered in.
         */
        const currentPageInput = this.currentPageInputRef();
        if (currentPageInput) {
            currentPageInput.nativeElement.value = String(this.page.current);
        }
    }
}

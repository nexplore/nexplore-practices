/*
 * Copyright (c) 2016-2023 VMware, Inc. All Rights Reserved.
 * This software is released under MIT license.
 * The full license information can be found in LICENSE in the root directory of https://github.com/vmware-clarity/ng-clarity.
 */
import {
    Component,
    ContentChild,
    ElementRef,
    EventEmitter,
    HostBinding,
    Input,
    OnDestroy,
    OnInit,
    Output,
    ViewChild,
    ChangeDetectionStrategy,
} from '@angular/core';
import { DestroyService } from '@nexplore/practices-ui';
import { TranslatePipe } from '@ngx-translate/core';
import { combineLatest, merge, Observable, startWith, Subscription, switchMap, takeUntil, tap } from 'rxjs';

import { PuibeIconArrowEndComponent } from '../../icons/icon-arrow-end.component';
import { PuibeIconArrowSlidingComponent } from '../../icons/icon-arrow-sliding.component';
import { PuibeTableComponent } from '../table.component';
import { DEFAULT_PAGE_SIZE } from './config';
import { PageService } from './page.service';
import { PuibeTablePageSizeComponent } from './table-page-size.component';

@Component({
    standalone: true,
    selector: 'puibe-table-pagination',
    templateUrl: './table-pagination.component.html',
    providers: [DestroyService],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [TranslatePipe, PuibeIconArrowEndComponent, PuibeIconArrowSlidingComponent],
})
export class PuibeTablePaginationComponent implements OnDestroy, OnInit {
    /**
     * Subscription to the page service changes
     */
    private _pageSubscription: Subscription;

    @HostBinding('class')
    public className = 'flex justify-between';

    @ContentChild(PuibeTablePageSizeComponent) public _pageSizeComponent: PuibeTablePageSizeComponent;
    @ViewChild('currentPageInput') public currentPageInputRef: ElementRef;

    public readonly commonStringsKeys = {
        firstPage: 'Practices.Labels_Table_FirstPage',
        lastPage: 'Practices.Labels_Table_LastPage',
        nextPage: 'Practices.Labels_Table_NextPage',
        previousPage: 'Practices.Labels_Table_PreviousPage',
        currentPage: 'Practices.Labels_Table_CurrentPage',
        totalPages: 'Practices.Labels_Table_TotalPage',
        of: 'Practices.Labels_Table_Of',
    };

    @Input()
    public disableCurrentPageInput: boolean;

    /**
     * Page size
     */
    public get pageSize(): number | string {
        return this.page.size;
    }

    @Input()
    public set pageSize(size: number | string) {
        if (typeof size === 'number') {
            this.page.size = size;
        }
    }

    /**
     * Total items (needed to guess the last page)
     */
    public get totalItems(): number | string {
        return this.page.totalItems;
    }

    @Input()
    public set totalItems(total: number | string) {
        if (typeof total === 'number') {
            this.page.totalItems = total;
        }
    }

    /**
     * Last page
     */
    public get lastPage(): number | string {
        return this.page.last;
    }

    @Input()
    public set lastPage(last: number | string) {
        if (typeof last === 'number') {
            this.page.last = last;
        }
    }

    /**
     * Current page
     */
    public get currentPage(): number | string {
        return this.page.current;
    }

    @Input()
    public set currentPage(page: number | string) {
        if (typeof page === 'number') {
            this.page.current = page;
        }
    }

    @Input()
    public showFirstAndLastPageButton = false;

    @Output() public currentPageChange = new EventEmitter<number>(false);

    constructor(
        private _table: PuibeTableComponent,
        private _destroy$: DestroyService,
        public page: PageService
    ) {}

    /*
     * Subscription to the Page service for page changes.
     * Note: this only emits after the datagrid is initialized/stabalized and the page changes.
     */
    public ngOnInit() {
        // Hook up with view source
        this._table.tableViewSource$
            .pipe(
                switchMap((viewSource) =>
                    merge(
                        new Observable(() =>
                            combineLatest([
                                this.page.change.pipe(
                                    startWith(this.page.current),
                                    tap((page) => this._table.triggerInteractionEvent({ type: 'page', number: page }))
                                ),
                                this.page.sizeChange.pipe(
                                    startWith(this.page.size),
                                    tap((size) =>
                                        this._table.triggerInteractionEvent({ type: 'page-size', number: size })
                                    )
                                ),
                            ]).subscribe(([page, size]) => {
                                viewSource.page((page - 1) * size, size);
                            })
                        ),
                        new Observable(() =>
                            viewSource.page$.subscribe((page) => {
                                this.page.totalItems = page.total;
                            })
                        ),
                        new Observable(() =>
                            viewSource.queryParams$.subscribe((params) => {
                                if (!params.take) {
                                    // Initially, the take param is always zero, as this is a invalid value, we ignore it.
                                    return;
                                }

                                // Update the ui, when the view source is programmatically changed
                                if (params.take !== this.page.size) {
                                    this.page.size = params.take;
                                }

                                if (params.skip !== (this.page.current - 1) * this.page.size) {
                                    this.page.current = Math.floor(params.skip / this.page.size) + 1;
                                }
                            })
                        )
                    )
                ),
                takeUntil(this._destroy$)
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
    }

    public ngOnDestroy() {
        this.page.resetPageSize(true);
        if (this._pageSubscription) {
            this._pageSubscription.unsubscribe();
        }
    }

    /**
     * Moves to the previous page if it exists
     */
    public previous() {
        this.page.previous();
    }

    /**
     * Moves to the next page if it exists
     */
    public next() {
        this.page.next();
    }

    /**
     * Index of the first item displayed on the current page, starting at 0, -1 if none displayed
     */
    public get firstItem(): number {
        return this.page.firstItem;
    }

    /**
     * Index of the last item displayed on the current page, starting at 0, -1 if none displayed
     */
    public get lastItem(): number {
        return this.page.lastItem;
    }

    /**
     * Conditionally adds page numbers before and after the current page
     */
    public get middlePages(): number[] {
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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: method signature, see #161
    public updateCurrentPage(event: any): void {
        const parsed = parseInt(event.target.value);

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
        this.currentPageInputRef.nativeElement.value = this.page.current;
    }
}

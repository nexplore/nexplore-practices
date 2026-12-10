/*
 * Copyright (c) 2016-2023 VMware, Inc. All Rights Reserved.
 * This software is released under MIT license.
 * The full license information can be found in LICENSE in the root directory of https://github.com/vmware-clarity/ng-clarity.
 */

import {
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    contentChild,
    DestroyRef,
    effect,
    inject,
    input,
    numberAttribute,
    output,
    untracked,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { TranslateModule } from '@ngx-translate/core';
import { EMPTY, merge, switchMap, tap } from 'rxjs';

import { PuiIconArrowEndComponent } from '../../icons/icon-arrow-end.component';
import { PuiIconArrowSlidingComponent } from '../../icons/icon-arrow-sliding.component';
import { PuiTableViewSourceDirective } from '../data-source/table-view-source.directive';
import { TableViewSource } from '../table-view-source';
import { DEFAULT_PAGE_SIZE } from './config';
import { PageService } from './page.service';
import { PuiTablePageSizeComponent } from './table-page-size.component';

const optionalNumberAttribute = (value: unknown) =>
    value === undefined || value === null || value === '' ? undefined : numberAttribute(value);

/**
 * Composable pagination bar. Works inside a `[puiTableViewSource]` subtree, with an explicit
 * `[tableViewSource]` input, or standalone via `totalItems` / `pageSize` / `currentPage` / `currentPageChange`.
 */
@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-table-pagination',
    templateUrl: './table-pagination.component.html',
    providers: [PageService],
    imports: [TranslateModule, PuiIconArrowEndComponent, PuiIconArrowSlidingComponent],
    host: {
        class: 'flex justify-between',
    },
})
export class PuiTablePaginationComponent {
    private readonly _viewSourceDirective = inject(PuiTableViewSourceDirective, { optional: true });
    readonly page = inject(PageService);

    protected readonly pageSizeComponent = contentChild(PuiTablePageSizeComponent);

    readonly commonStringsKeys = {
        firstPage: 'Practices.Labels_Table_FirstPage',
        lastPage: 'Practices.Labels_Table_LastPage',
        nextPage: 'Practices.Labels_Table_NextPage',
        previousPage: 'Practices.Labels_Table_PreviousPage',
        currentPage: 'Practices.Labels_Table_CurrentPage',
        totalPages: 'Practices.Labels_Table_TotalPage',
        of: 'Practices.Labels_Table_Of',
    };

    /** Optional explicit view source when not placed inside a `[puiTableViewSource]` host. */
    readonly tableViewSource = input<TableViewSource<any> | null | undefined>(undefined);

    readonly disableCurrentPageInput = input(false, { transform: booleanAttribute });

    /** Page size, defaults to `DEFAULT_PAGE_SIZE` */
    readonly pageSize = input<number | undefined, unknown>(undefined, { transform: optionalNumberAttribute });

    /** Total items (needed to guess the last page), by default the total of the view source is used */
    readonly totalItems = input<number | undefined, unknown>(undefined, { transform: optionalNumberAttribute });

    /** Last page, by default computed from the total items and the page size */
    readonly lastPage = input<number | undefined, unknown>(undefined, { transform: optionalNumberAttribute });

    /** Current page, starting at 1 */
    readonly currentPage = input<number | undefined, unknown>(undefined, { transform: optionalNumberAttribute });

    readonly showFirstAndLastPageButton = input(false, { transform: booleanAttribute });

    /** Emits when the current page changes */
    readonly currentPageChange = output<number>();

    private readonly _effectiveViewSource = computed(
        () => this.tableViewSource() ?? this._viewSourceDirective?.currentTableViewSource() ?? null,
    );

    constructor() {
        if (!this.page.size()) {
            this.page.setSize(DEFAULT_PAGE_SIZE);
        }
        inject(DestroyRef).onDestroy(() => this.page.resetPageSize());

        this._applyOnChange(this.pageSize, (size) => this.page.setSize(size));
        this._applyOnChange(this.totalItems, (total) => this.page.setTotalItems(total));
        this._applyOnChange(this.lastPage, (last) => this.page.setLast(last));
        this._applyOnChange(this.currentPage, (current) => this.page.setCurrent(current));

        effect(() => {
            const viewSource = this._effectiveViewSource();
            const current = this.page.current();
            const size = this.page.size();
            if (viewSource) {
                untracked(() => viewSource.page((current - 1) * size, size));
            }
        });

        let previousPage = this.page.current();
        effect(() => {
            const current = this.page.current();
            if (current !== previousPage) {
                previousPage = current;
                untracked(() => this.currentPageChange.emit(current));
            }
        });

        toObservable(this._effectiveViewSource)
            .pipe(
                switchMap((viewSource) =>
                    viewSource
                        ? merge(
                              viewSource.page$.pipe(tap((page) => this.page.setTotalItems(page.total))),
                              viewSource.queryParams$.pipe(
                                  tap((params) => {
                                      if (!params?.take) {
                                          return;
                                      }

                                      this.page.setSize(params.take);
                                      if (params.skip !== undefined) {
                                          this.page.setCurrent(Math.floor(params.skip / params.take) + 1);
                                      }
                                  }),
                              ),
                          )
                        : EMPTY,
                ),
                takeUntilDestroyed(),
            )
            .subscribe();
    }

    /** Navigates to the given page (user interaction) */
    goTo(page: number) {
        const target = Math.min(Math.max(page, 1), this.page.last());
        if (target !== this.page.current()) {
            this.page.setCurrent(target);
            this._viewSourceDirective?.triggerInteractionEvent({ type: 'page', number: target });
        }
    }

    /**
     * We only update the pagination's current page on blur of the input field, or
     * when they press enter.
     */
    updateCurrentPage(event: Event): void {
        const target = event.target as HTMLInputElement | null;
        const parsed = target ? parseInt(target.value) : NaN;

        if (!isNaN(parsed)) {
            this.goTo(parsed);
        }

        if (target) {
            target.value = String(this.page.current());
        }
    }

    private _applyOnChange<T>(value: () => T | undefined, apply: (value: T) => void) {
        effect(() => {
            const v = value();
            if (v !== undefined) {
                untracked(() => apply(v));
            }
        });
    }
}

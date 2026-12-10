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
    effect,
    inject,
    input,
    numberAttribute,
    untracked,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { PuiIconArrowEndComponent } from '../../icons/icon-arrow-end.component';
import { PuiIconArrowSlidingComponent } from '../../icons/icon-arrow-sliding.component';
import { PAGINATION } from '../core/features/pagination.feature';
import { PuiTableHost } from '../table-host';
import { DEFAULT_PAGE_SIZE } from './config';
import { PuiTablePageSizeComponent } from './table-page-size.component';

const optionalNumberAttribute = (value: unknown) =>
    value === undefined || value === null || value === '' ? undefined : numberAttribute(value);

/**
 * Pagination bar of a table (`PAGINATION`): previous/next, current page input and an optional
 * `pui-table-page-size`. Project it into `pui-table` / `pui-grid-table`; it pages the rows, or the data source with
 * `[puiTableViewSource]`. `[(puiPagination)]` on the table binds the page.
 *
 * ```html
 * <pui-table-pagination pageSize="10">
 *     <pui-table-page-size>Rows per page</pui-table-page-size>
 * </pui-table-pagination>
 * ```
 */
@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-table-pagination',
    templateUrl: './table-pagination.component.html',
    imports: [TranslatePipe, PuiIconArrowEndComponent, PuiIconArrowSlidingComponent],
    host: {
        class: 'pui-table-pagination',
    },
})
export class PuiTablePaginationComponent {
    readonly pagination = inject(PuiTableHost).core.use(PAGINATION);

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

    readonly disableCurrentPageInput = input(false, { transform: booleanAttribute });

    /** Initial page size, default `DEFAULT_PAGE_SIZE` (the pagination state of the table wins when set) */
    readonly pageSize = input<number | undefined, unknown>(undefined, { transform: optionalNumberAttribute });

    readonly showFirstAndLastPageButton = input(false, { transform: booleanAttribute });

    /** Current page, starting at 1 */
    readonly current = computed(() => this.pagination.pageIndex() + 1);
    readonly last = computed(() => this.pagination.pageCount());

    constructor() {
        effect(() => {
            const size = this.pageSize();
            untracked(() => {
                if (!this.pagination.pageSize()) this.pagination.setPageSize(size ?? DEFAULT_PAGE_SIZE);
            });
        });
    }

    /** Navigates to the given page, starting at 1 */
    goTo(page: number) {
        this.pagination.setPage(Math.min(Math.max(page, 1), this.last()) - 1);
    }

    /** Applies the page input on blur or Enter */
    updateCurrentPage(event: Event): void {
        const target = event.target as HTMLInputElement | null;
        const parsed = target ? parseInt(target.value) : NaN;

        if (!isNaN(parsed)) {
            this.goTo(parsed);
        }

        if (target) {
            target.value = String(this.current());
        }
    }
}

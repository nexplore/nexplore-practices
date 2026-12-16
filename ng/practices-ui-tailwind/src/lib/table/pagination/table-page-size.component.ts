/*
 * Copyright (c) 2016-2023 VMware, Inc. All Rights Reserved.
 * This software is released under MIT license.
 * The full license information can be found in LICENSE in the root directory of https://github.com/vmware-clarity/ng-clarity.
 */

import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { PAGINATION } from '../core/features/pagination.feature';
import { PuiIconComponent } from '../../icons/icon.component';
import { PuiTableHost } from '../table-host';
import { DEFAULT_PAGE_SIZE_OPTIONS } from './config';

let nextUniqueId = 0;

/** Page size select of `pui-table-pagination`; the projected content is its label. */
@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-table-page-size',
    imports: [PuiIconComponent],
    templateUrl: './table-page-size.component.html',
    host: { class: 'pui-table-page-size' },
})
export class PuiTablePageSizeComponent {
    readonly pagination = inject(PuiTableHost).core.use(PAGINATION);

    readonly pageSizeOptions = input<number[]>(DEFAULT_PAGE_SIZE_OPTIONS);
    readonly pageSizeOptionsId = input('pui-table-page-size-' + nextUniqueId++);

    readonly currentPageSizeOptions = computed(() => {
        const options = this.pageSizeOptions() ?? [];
        const current = this.pagination.pageSize();
        return options.includes(current) ? options : [current, ...options];
    });

    changePageSize(event: Event) {
        this.pagination.setPageSize(Number((event.target as HTMLSelectElement).value));
    }
}

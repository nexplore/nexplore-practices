/*
 * Copyright (c) 2016-2023 VMware, Inc. All Rights Reserved.
 * This software is released under MIT license.
 * The full license information can be found in LICENSE in the root directory of https://github.com/vmware-clarity/ng-clarity.
 */

import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { PuiTableViewSourceDirective } from '../data-source/table-view-source.directive';
import { DEFAULT_PAGE_SIZE_OPTIONS } from './config';
import { PageService } from './page.service';

let nextUniqueId = 0;

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-table-page-size',
    templateUrl: './table-page-size.component.html',
    host: { class: 'pui-table-page-size' },
})
export class PuiTablePageSizeComponent {
    private readonly _viewSourceDirective = inject(PuiTableViewSourceDirective, { optional: true });
    readonly page = inject(PageService);

    readonly pageSizeOptions = input<number[]>(DEFAULT_PAGE_SIZE_OPTIONS);
    readonly pageSizeOptionsId = input('pui-table-page-size-' + nextUniqueId++);

    /** The page size options offered, falls back to the current page size if no options are set */
    readonly currentPageSizeOptions = computed(() => {
        const pageSizeOptions = this.pageSizeOptions();
        return !pageSizeOptions || pageSizeOptions.length === 0 ? [this.page.size()] : pageSizeOptions;
    });

    /** Changes the page size (user interaction) */
    changePageSize(event: Event) {
        const size = Number((event.target as HTMLSelectElement).value);
        this.page.setSize(size);
        this._viewSourceDirective?.triggerInteractionEvent({ type: 'page-size', number: size });
    }
}

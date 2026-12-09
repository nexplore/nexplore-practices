/*
 * Copyright (c) 2016-2023 VMware, Inc. All Rights Reserved.
 * This software is released under MIT license.
 * The full license information can be found in LICENSE in the root directory of https://github.com/vmware-clarity/ng-clarity.
 */

import {
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    computed,
    DestroyRef,
    ElementRef,
    inject,
    input,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DEFAULT_PAGE_SIZE_OPTIONS } from './config';

import { A11yModule } from '@angular/cdk/a11y';
import { PageService } from './page.service';

let nextUniqueId = 0;

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-table-page-size',
    templateUrl: './table-page-size.component.html',
    imports: [FormsModule, A11yModule],
})
export class PuiTablePageSizeComponent {
    readonly page = inject(PageService);
    private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

    readonly pageSizeOptions = input<number[]>(DEFAULT_PAGE_SIZE_OPTIONS);
    readonly pageSizeOptionsId = input('pui-table-page-size-' + nextUniqueId++);

    /** The page size options offered, falls back to the current page size if no options are set */
    readonly currentPageSizeOptions = computed(() => {
        const pageSizeOptions = this.pageSizeOptions();
        return !pageSizeOptions || pageSizeOptions.length === 0 ? [this.page.size] : pageSizeOptions;
    });

    constructor() {
        // The page size lives in the (non-reactive) PageService, make sure the view reflects its changes
        const changeDetectorRef = inject(ChangeDetectorRef);
        const subscription = this.page.sizeChange.subscribe(() => changeDetectorRef.markForCheck());
        inject(DestroyRef).onDestroy(() => subscription.unsubscribe());
    }

    getLabel() {
        return this._elementRef.nativeElement.innerText;
    }
}

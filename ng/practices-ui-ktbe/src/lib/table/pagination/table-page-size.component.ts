/*
 * Copyright (c) 2016-2023 VMware, Inc. All Rights Reserved.
 * This software is released under MIT license.
 * The full license information can be found in LICENSE in the root directory of https://github.com/vmware-clarity/ng-clarity.
 */

import { Component, Input, OnInit, inject, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DEFAULT_PAGE_SIZE_OPTIONS } from './config';

import { PageService } from './page.service';
import { A11yModule } from '@angular/cdk/a11y';

let nextUniqueId = 0;

@Component({
    standalone: true,
    selector: 'puibe-table-page-size',
    templateUrl: './table-page-size.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [FormsModule, A11yModule],
})
export class PuibeTablePageSizeComponent implements OnInit {
    public readonly page = inject(PageService);

    @Input() public pageSizeOptions: number[] = DEFAULT_PAGE_SIZE_OPTIONS;
    @Input() public pageSizeOptionsId = 'puibe-table-page-size-' + nextUniqueId++;

    public ngOnInit() {
        if (!this.pageSizeOptions || this.pageSizeOptions.length === 0) {
            this.pageSizeOptions = [this.page.size];
        }
    }

    /** The projected content labels the select. Reading the DOM text in a binding would also contain the options. */
    protected get labelId() {
        return this.pageSizeOptionsId + '-label';
    }
}

/*
 * Copyright (c) 2016-2023 VMware, Inc. All Rights Reserved.
 * This software is released under MIT license.
 * The full license information can be found in LICENSE in the root directory of https://github.com/vmware-clarity/ng-clarity.
 */

import { computed, Injectable, signal } from '@angular/core';

/**
 * The paging state of a table, provided by the table and shared by the pagination components.
 */
@Injectable()
export class PageService {
    private readonly _size = signal(0);
    private readonly _current = signal(1);
    private readonly _totalItems = signal<number | undefined>(undefined);
    private readonly _lastOverride = signal<number | undefined>(undefined);

    /** Page size, a value of 0 means no pagination */
    readonly size = this._size.asReadonly();

    /** Current page, starting at 1 */
    readonly current = this._current.asReadonly();

    /** Total items (needed to guess the last page), 0 if unknown */
    readonly totalItems = computed(() => this._totalItems() ?? 0);

    /** Last page */
    readonly last = computed(() => {
        const lastOverride = this._lastOverride();
        if (lastOverride) {
            return lastOverride;
        }

        // If the last page isn't known, we compute it from the total items
        const size = this.size();
        const totalItems = this.totalItems();
        return size > 0 && totalItems ? Math.ceil(totalItems / size) : 1;
    });

    /** Index of the first item displayed on the current page, starting at 0, -1 if none displayed */
    readonly firstItem = computed(() => {
        if (this._totalItems() === 0) {
            return -1;
        }

        return this.size() === 0 ? 0 : (this.current() - 1) * this.size();
    });

    /** Index of the last item displayed on the current page, starting at 0, -1 if none displayed */
    readonly lastItem = computed(() => {
        const totalItems = this.totalItems();
        if (this._totalItems() === 0) {
            return -1;
        }

        if (this.size() === 0) {
            return totalItems - 1;
        }

        const lastInPage = this.current() * this.size() - 1;
        return totalItems ? Math.min(lastInPage, totalItems - 1) : lastInPage;
    });

    setSize(size: number) {
        const oldSize = this._size();
        if (size === oldSize) {
            return;
        }

        // Keep the first item of the old page displayed on the new one
        const current = size === 0 ? 1 : Math.floor((oldSize / size) * (this._current() - 1)) + 1;
        this._size.set(size);
        this._current.set(current);
    }

    setCurrent(page: number) {
        this._current.set(page);
    }

    setTotalItems(total: number | null | undefined) {
        this._totalItems.set(total ?? undefined);
        // If we have less items than before, we might need to change the current page
        if (this.current() > this.last()) {
            this._current.set(this.last());
        }
    }

    setLast(page: number | undefined) {
        this._lastOverride.set(page);
    }

    /** Moves to the previous page if it exists */
    previous() {
        if (this.current() > 1) {
            this._current.update((current) => current - 1);
        }
    }

    /** Moves to the next page if it exists */
    next() {
        if (this.current() < this.last()) {
            this._current.update((current) => current + 1);
        }
    }

    /** Resets the page size to 0 (no pagination) */
    resetPageSize() {
        this.setSize(0);
    }
}

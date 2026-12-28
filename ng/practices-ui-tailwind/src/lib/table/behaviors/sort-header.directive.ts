import { computed, Directive, inject, input } from '@angular/core';
import { SORTING } from '../core/features/sorting.feature';
import { PuiTableHost } from '../table-host';

/**
 * Makes a header cell sort its column: click (or Enter/Space on the cell's button) cycles ascending, descending,
 * unsorted; Shift adds the column to a multi-column sort (`[multiSort]` on `puiSorting`). Sets `aria-sort`.
 *
 * The layouts put it on the header cell of every `sortable` column; on custom markup use it directly:
 * `<th puiSortHeader="name"><button type="button">Name</button></th>`.
 */
@Directive({
    selector: '[puiSortHeader]',
    exportAs: 'puiSortHeader',
    host: {
        '[attr.aria-sort]': 'ariaSort()',
        '[attr.data-sorted]': 'direction()',
        '(click)': 'onClick($event)',
    },
})
export class PuiSortHeaderDirective {
    private readonly _host = inject(PuiTableHost);
    private readonly _sorting = this._host.core.use(SORTING);

    /** Column id; empty or `null` disables sorting on this cell */
    readonly puiSortHeader = input<string | null | undefined>(undefined);

    readonly active = computed(() => !!this.puiSortHeader());
    readonly direction = computed(() => {
        const id = this.puiSortHeader();
        return id ? this._sorting.direction(id) : null;
    });
    /** Position in a multi-column sort when more than one column is sorted */
    readonly priority = computed(() => {
        const id = this.puiSortHeader();
        return id && this._sorting.sort().length > 1 ? this._sorting.priority(id) : null;
    });
    readonly ariaSort = computed(() => {
        if (!this.active()) return null;
        const direction = this.direction();
        return direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : 'none';
    });

    onClick(event: MouseEvent) {
        const id = this.puiSortHeader();
        // Resize handles and other controls inside the header cell handle their own clicks
        if (!id || (event.target as Element | null)?.closest?.('[data-pui-no-sort]')) return;
        this._sorting.toggle(id, event.shiftKey);
    }
}

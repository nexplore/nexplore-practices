import { computed, Directive, inject, input } from '@angular/core';
import { FILTERING } from '../core/features/filtering.feature';
import { PuiTableHost } from '../table-host';

/**
 * Binds a text input to the global filter of the table (`FILTERING`): `<input puiTableFilter aria-label="Search">`.
 * Place it in the table's toolbar.
 */
@Directive({
    selector: 'input[puiTableFilter]',
    host: {
        type: 'search',
        '[value]': 'filtering.filter().global',
        '(input)': 'onInput($event)',
    },
})
export class PuiTableFilterDirective {
    readonly filtering = inject(PuiTableHost).core.use(FILTERING);

    onInput(event: Event) {
        this.filtering.setGlobalFilter((event.target as HTMLInputElement).value);
    }
}

/**
 * Binds an input or select to the filter of one column (`FILTERING`, matched by the column's `filterFn`, default
 * "contains"): `<select puiColumnFilter="city">`. An empty value removes the filter.
 */
@Directive({
    selector: 'input[puiColumnFilter], select[puiColumnFilter]',
    host: {
        '[value]': 'value()',
        '(input)': 'onInput($event)',
        '(change)': 'onInput($event)',
    },
})
export class PuiColumnFilterDirective {
    readonly filtering = inject(PuiTableHost).core.use(FILTERING);

    /** Column id */
    readonly puiColumnFilter = input.required<string>();

    readonly value = computed(() => String(this.filtering.filter().columns[this.puiColumnFilter()] ?? ''));

    onInput(event: Event) {
        const value = (event.target as HTMLInputElement | HTMLSelectElement).value;
        this.filtering.setColumnFilter(this.puiColumnFilter(), value === '' ? undefined : value);
    }
}

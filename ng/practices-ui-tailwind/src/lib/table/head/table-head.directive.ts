import { booleanAttribute, computed, Directive, input, Signal, signal } from '@angular/core';

export type PuiTableAriaSort = 'ascending' | 'descending' | 'none' | null;

/**
 * Header cell (`<th>`) of a composable `puiTable`.
 *
 * When a `button[puiTableSort]` is placed inside it, `aria-sort` is synchronized automatically.
 */
@Directive({
    selector: 'th[puiTableHead]',
    host: {
        class: 'group border-b align-middle font-medium leading-tight',
        role: 'columnheader',
        '[class.p-3]': '!noPadding()',
        '[class.text-left]': "align() === 'left'",
        '[class.text-center]': "align() === 'center'",
        '[class.text-right]': "align() === 'right'",
        '[attr.aria-sort]': 'ariaSort()',
    },
})
export class PuiTableHeadDirective {
    private readonly _sortStateSignal = signal<Signal<PuiTableAriaSort> | null>(null);

    readonly align = input<'center' | 'right' | 'left'>('left');

    readonly noPadding = input(false, { transform: booleanAttribute });

    readonly ariaSort = computed<PuiTableAriaSort>(() => this._sortStateSignal()?.() ?? null);

    /** @internal Called by `button[puiTableSort]` to reflect its sort state as `aria-sort` on the `<th>`. */
    registerSortState(ariaSort: Signal<PuiTableAriaSort> | null) {
        this._sortStateSignal.set(ariaSort);
    }
}

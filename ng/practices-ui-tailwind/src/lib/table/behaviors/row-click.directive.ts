import { Directive, output } from '@angular/core';

/**
 * Makes the rows of a table clickable: `(puiRowClick)` emits the item of a row clicked (or activated with Enter).
 * Clicks on links, buttons and other controls inside the row are ignored. Rows become focusable and show a pointer.
 *
 * ```html
 * <pui-table [data]="people" (puiRowClick)="open($event)">...</pui-table>
 * ```
 */
@Directive({
    selector: '[puiRowClick]',
    host: { '[attr.data-clickable-rows]': '""' },
})
export class PuiRowClickDirective<TData = any> {
    readonly puiRowClick = output<TData>();
}

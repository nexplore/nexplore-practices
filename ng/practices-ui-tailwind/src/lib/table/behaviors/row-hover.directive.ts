import { Directive } from '@angular/core';

/**
 * Emphasizes the row under the pointer (and the focused row). Clickable and selectable rows are emphasized anyway.
 *
 * ```html
 * <pui-grid-table [data]="people" puiRowHover>...</pui-grid-table>
 * ```
 */
@Directive({
    selector: '[puiRowHover]',
    host: { '[attr.data-row-hover]': '""' },
})
export class PuiRowHoverDirective {}

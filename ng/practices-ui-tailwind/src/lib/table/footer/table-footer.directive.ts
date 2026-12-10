import { Directive, ElementRef, inject } from '@angular/core';

/**
 * Footer of a composable `puiTable`.
 *
 * Attach to `<tfoot>` inside the table for summary rows (cells inside receive `font-medium`),
 * or to a container element below the table (e.g. `<div puiTableFooter>`) for pagination and summaries.
 */
@Directive({
    selector: 'tfoot[puiTableFooter], [puiTableFooter]',
    host: {
        '[attr.role]': "isTfoot ? 'rowgroup' : null",
        '[class.mt-2]': '!isTfoot',
    },
})
export class PuiTableFooterDirective {
    private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

    readonly isTfoot = this._elementRef.nativeElement.tagName === 'TFOOT';
}

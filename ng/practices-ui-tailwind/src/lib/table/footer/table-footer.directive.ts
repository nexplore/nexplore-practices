import { booleanAttribute, computed, Directive, ElementRef, inject, input } from '@angular/core';
import { PuiTableDirective } from '../table.directive';

/**
 * Footer of a composable `puiTable`.
 *
 * Attach to `<tfoot>` inside the table for summary rows (cells inside receive `font-medium`),
 * or to a container element below the table (e.g. `<div puiTableFooter>`) for pagination and summaries.
 */
@Directive({
    selector: 'tfoot[puiTableFooter], [puiTableFooter]',
    host: {
        class: 'pui-table-footer',
        '[attr.role]': "isTfoot ? 'rowgroup' : null",
        '[attr.data-tfoot]': "isTfoot ? 'true' : null",
        '[attr.data-sticky]': "effectiveSticky() ? 'true' : null",
    },
})
export class PuiTableFooterDirective {
    private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly _table = inject(PuiTableDirective, { optional: true });

    readonly isTfoot = this._elementRef.nativeElement.tagName === 'TFOOT';

    /** Makes the footer stick to the bottom of the scroll container. Defaults to `table.useStickyFooter`. */
    readonly sticky = input<boolean | undefined, unknown>(undefined, {
        transform: (value: unknown) => (value === undefined ? undefined : booleanAttribute(value)),
    });

    readonly effectiveSticky = computed(() => this.sticky() ?? !!this._table?.useStickyFooter());
}

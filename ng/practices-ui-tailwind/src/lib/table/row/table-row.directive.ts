import { booleanAttribute, Directive, input } from '@angular/core';

/**
 * Row (`<tr>`) of a composable `puiTable`.
 */
@Directive({
    selector: 'tr[puiTableRow]',
    host: {
        class: 'group font-light',
        role: 'row',
    },
})
export class PuiTableRowDirective {
    readonly borderBottom = input(true, { transform: booleanAttribute });

    readonly borderTop = input(false, { transform: booleanAttribute });
}

import { Directive } from '@angular/core';

/**
 * Body row group (`<tbody>`) of a composable `puiTable`.
 */
@Directive({
    selector: 'tbody[puiTableBody]',
    host: {
        class: 'pui-table-body',
        role: 'rowgroup',
    },
})
export class PuiTableBodyDirective {}

import { Directive } from '@angular/core';

/**
 * Body row group (`<tbody>`) of a composable `puiTable`.
 */
@Directive({
    selector: 'tbody[puiTableBody]',
    host: {
        role: 'rowgroup',
    },
})
export class PuiTableBodyDirective {}

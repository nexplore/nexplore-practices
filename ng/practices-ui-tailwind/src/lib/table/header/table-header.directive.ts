import { Directive } from '@angular/core';

/**
 * Header row group (`<thead>`) of a composable `puiTable`.
 */
@Directive({
    selector: 'thead[puiTableHeader]',
    host: {
        role: 'rowgroup',
    },
})
export class PuiTableHeaderDirective {}

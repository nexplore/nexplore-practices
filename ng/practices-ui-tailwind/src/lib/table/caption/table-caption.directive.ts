import { Directive } from '@angular/core';

/**
 * Accessible caption (`<caption>`) for a composable `puiTable`.
 */
@Directive({
    selector: 'caption[puiTableCaption]',
    host: {
        class: 'pui-table-caption',
    },
})
export class PuiTableCaptionDirective {}

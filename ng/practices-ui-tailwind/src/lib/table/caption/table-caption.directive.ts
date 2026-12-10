import { Directive } from '@angular/core';

/**
 * Accessible caption (`<caption>`) for a composable `puiTable`.
 */
@Directive({
    selector: 'caption[puiTableCaption]',
    host: {
        class: 'mt-3 text-left text-sm text-border caption-bottom',
    },
})
export class PuiTableCaptionDirective {}

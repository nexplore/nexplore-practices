import { Directive } from '@angular/core';

@Directive({
    selector: '[puiDetailPage]',
    host: { class: 'mt-11 md:mt-28 lg:mt-40' },
})
export class PuiDetailPageDirective {}

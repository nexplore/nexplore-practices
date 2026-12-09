import { Directive } from '@angular/core';

@Directive({
    selector: '[puiDetailPage]',
    host: { class: 'mt-[2.8rem] md:mt-[7.2rem] lg:mt-[10.3rem]' },
})
export class PuiDetailPageDirective {}

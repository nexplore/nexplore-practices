import { Directive } from '@angular/core';

@Directive({
    selector: '[puiNotice]',
    host: { class: 'mt-2 text-base font-light leading-tight' },
})
export class PuiNoticeDirective {}

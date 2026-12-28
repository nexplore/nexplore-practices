import { Directive } from '@angular/core';

@Directive({
    selector: '[puiNotice]',
    host: { class: 'pui-notice' },
})
export class PuiNoticeDirective {}

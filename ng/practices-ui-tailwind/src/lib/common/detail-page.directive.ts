import { Directive } from '@angular/core';

@Directive({
    selector: '[puiDetailPage]',
    host: { class: 'pui-detail-page' },
})
export class PuiDetailPageDirective {}

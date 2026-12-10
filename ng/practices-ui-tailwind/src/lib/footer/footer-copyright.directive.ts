import { Directive } from '@angular/core';

@Directive({
    selector: '[puiFooterCopyright]',
    host: { class: 'text-xs font-light leading-normal' },
})
export class PuiFooterCopyrightDirective {}

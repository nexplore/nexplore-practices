import { Directive } from '@angular/core';

@Directive({
    selector: '[puiFooterCopyright]',
    host: { class: 'text-very-small font-light leading-normal' },
})
export class PuiFooterCopyrightDirective {}

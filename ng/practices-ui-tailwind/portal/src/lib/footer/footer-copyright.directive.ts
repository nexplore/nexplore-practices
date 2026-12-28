import { Directive } from '@angular/core';

@Directive({
    selector: '[puiFooterCopyright]',
    host: { class: 'pui-footer-copyright' },
})
export class PuiFooterCopyrightDirective {}

import { Directive } from '@angular/core';

@Directive({
    selector: '[puiContainer]',
    host: { class: 'pui-container' },
})
export class PuiContainerDirective {}

import { Directive } from '@angular/core';

@Directive({
    selector: '[puiContainer]',
    host: { class: 'container mx-auto max-w-container-max' },
})
export class PuiContainerDirective {}

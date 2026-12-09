import { Directive } from '@angular/core';

@Directive({
    selector: '[puiContainer]',
    host: { class: 'container mx-auto max-w-[1350px]' },
})
export class PuiContainerDirective {}

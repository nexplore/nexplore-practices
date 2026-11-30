import { Component, Directive } from '@angular/core';

@Directive({
    standalone: true,
    selector: '[puiModalTitle]',
    host: {
        role: 'heading',
        'aria-level': '1',
    },
})
export class PuiModalTitleDirective {}

@Component({
    standalone: true,
    selector: 'pui-modal-title',
    template: `<ng-content></ng-content>`,
    hostDirectives: [PuiModalTitleDirective],
})
export class PuiModalTitleComponent {}


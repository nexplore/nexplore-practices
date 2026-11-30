import { Component, Directive } from '@angular/core';

@Directive({
    standalone: true,
    selector: '[puiModalSubtitle]',
    host: {
        role: 'heading',
        'aria-level': '2',
    },
})
export class PuiModalSubtitleDirective {}

@Component({
    standalone: true,
    selector: 'pui-modal-subtitle',
    template: `<ng-content></ng-content>`,
    hostDirectives: [PuiModalSubtitleDirective],
})
export class PuiModalSubtitleComponent {}


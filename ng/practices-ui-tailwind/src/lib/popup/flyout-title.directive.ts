import { Component, Directive } from '@angular/core';

@Directive({
    standalone: true,
    selector: '[puiFlyoutTitle]',
    host: {
        role: 'heading',
        'aria-level': '2',
    },
})
export class PuiFlyoutTitleDirective {}

@Component({
    standalone: true,
    selector: 'pui-flyout-title',
    template: `<ng-content></ng-content>`,
    hostDirectives: [PuiFlyoutTitleDirective],
})
export class PuiFlyoutTitleComponent {}


import { ChangeDetectionStrategy, Component, Directive } from '@angular/core';

@Directive({
    selector: '[puiFlyoutTitle]',
    host: {
        role: 'heading',
        'aria-level': '2',
    },
})
export class PuiFlyoutTitleDirective {}

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-flyout-title',
    template: `<ng-content />`,
    hostDirectives: [PuiFlyoutTitleDirective],
    host: { class: 'pui-flyout-title' },
})
export class PuiFlyoutTitleComponent {}

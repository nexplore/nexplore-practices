import { ChangeDetectionStrategy, Component, Directive } from '@angular/core';

@Directive({
    selector: '[puiModalTitle]',
    host: {
        role: 'heading',
        'aria-level': '1',
    },
})
export class PuiModalTitleDirective {}

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-modal-title',
    template: `<ng-content />`,
    hostDirectives: [PuiModalTitleDirective],
    host: { class: 'pui-modal-title' },
})
export class PuiModalTitleComponent {}

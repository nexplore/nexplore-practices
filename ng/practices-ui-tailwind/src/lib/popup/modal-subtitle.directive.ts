import { ChangeDetectionStrategy, Component, Directive } from '@angular/core';

@Directive({
    selector: '[puiModalSubtitle]',
    host: {
        role: 'heading',
        'aria-level': '2',
    },
})
export class PuiModalSubtitleDirective {}

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-modal-subtitle',
    template: `<ng-content />`,
    hostDirectives: [PuiModalSubtitleDirective],
    host: { class: 'pui-modal-subtitle' },
})
export class PuiModalSubtitleComponent {}

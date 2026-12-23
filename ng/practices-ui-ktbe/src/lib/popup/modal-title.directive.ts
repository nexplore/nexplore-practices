import { Component, Directive, HostBinding, ChangeDetectionStrategy } from '@angular/core';

@Directive({
    standalone: true,
    selector: '[puibeModalTitle]',
})
export class PuibeModalTitleDirective {
    @HostBinding('attr.role')
    public readonly role = 'heading';

    @HostBinding('attr.aria-level')
    public readonly ariaLevel = '1';
}

@Component({
    standalone: true,
    selector: 'puibe-modal-title',
    template: `<ng-content></ng-content>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    hostDirectives: [PuibeModalTitleDirective],
})
export class PuibeModalTitleComponent {}

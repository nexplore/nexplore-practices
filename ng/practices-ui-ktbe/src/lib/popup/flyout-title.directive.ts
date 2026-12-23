import { Component, Directive, HostBinding, ChangeDetectionStrategy } from '@angular/core';

@Directive({
    standalone: true,
    selector: '[puibeFlyoutTitle]',
})
export class PuibeFlyoutTitleDirective {
    @HostBinding('attr.role')
    public readonly role = 'heading';

    @HostBinding('attr.aria-level')
    public readonly ariaLevel = '2';
}

@Component({
    standalone: true,
    selector: 'puibe-flyout-title',
    template: `<ng-content></ng-content>`,
    changeDetection: ChangeDetectionStrategy.Eager,
    hostDirectives: [PuibeFlyoutTitleDirective],
})
export class PuibeFlyoutTitleComponent {}

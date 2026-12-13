import { Directive } from '@angular/core';
import { menuItemBehavior } from '../menu-item.directive';

@Directive({
    selector: '[puiFooterMenuItem]',
    hostDirectives: [menuItemBehavior],
    host: { class: 'pui-footer-menu-item' },
})
export class PuiFooterMenuItemDirective {}

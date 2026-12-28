import { Directive } from '@angular/core';
import { menuItemBehavior } from '../menu-item.directive';

@Directive({
    selector: '[puiHeaderServiceMenuItem]',
    hostDirectives: [menuItemBehavior],
    host: { class: 'pui-header-service-menu-item' },
})
export class PuiHeaderServiceMenuItemDirective {}

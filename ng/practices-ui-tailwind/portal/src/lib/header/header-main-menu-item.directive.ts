import { Directive, input } from '@angular/core';
import { menuItemBehavior } from '../menu-item.directive';

@Directive({
    selector: 'a[puiHeaderMainMenuItem], button[puiHeaderMainMenuItem]',
    hostDirectives: [menuItemBehavior],
    host: {
        class: 'pui-header-main-menu-item',
        '[attr.data-size]': "isSmall() ? 'small' : 'default'",
        '[attr.data-icon]': "isIcon() ? 'true' : null",
    },
})
export class PuiHeaderMainMenuItemDirective {
    readonly isSmall = input(false);
    readonly isIcon = input(false);
}

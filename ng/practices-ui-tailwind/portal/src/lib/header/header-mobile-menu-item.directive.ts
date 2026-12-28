import { Directive } from '@angular/core';

@Directive({
    selector: 'a[puiHeaderMobileMenuItem], button[puiHeaderMobileMenuItem]',
    host: { class: 'pui-header-mobile-menu-item' },
})
export class PuiHeaderMobileMenuItemDirective {}

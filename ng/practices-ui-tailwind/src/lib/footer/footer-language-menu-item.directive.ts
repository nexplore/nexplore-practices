import { Directive } from '@angular/core';

import { PuiHeaderLanguageMenuItemDirective } from '../header/header-language-menu-item.directive';

@Directive({
    selector: 'button[puiFooterLanguageMenuItem]',
    hostDirectives: [
        {
            directive: PuiHeaderLanguageMenuItemDirective,
            inputs: ['isActive', 'language'],
             
            outputs: ['languageChanged'],
        },
    ],
})
export class PuiFooterLanguageMenuItemDirective {}

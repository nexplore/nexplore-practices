import { Directive } from '@angular/core';

import { PuiHeaderLanguageMenuItemDirective } from '../header/header-language-menu-item.directive';

@Directive({
    standalone: true,
    selector: 'button[puiFooterLanguageMenuItem]',
    hostDirectives: [
        {
            directive: PuiHeaderLanguageMenuItemDirective,
            inputs: ['isActive', 'language'],
            // eslint-disable-next-line @angular-eslint/no-outputs-metadata-property
            outputs: ['languageChanged'],
        },
    ],
})
export class PuiFooterLanguageMenuItemDirective {}


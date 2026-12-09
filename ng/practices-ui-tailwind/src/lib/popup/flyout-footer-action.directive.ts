import { booleanAttribute, Directive, inject, input } from '@angular/core';

import { PuiFlyoutService } from './flyout.service';

@Directive({
    selector: 'button[puiFlyoutFooterAction], a[puiFlyoutFooterAction]',
    host: {
        '(click)': 'onClick()',
    },
})
export class PuiFlyoutFooterActionDirective {
    private readonly _puiFlyoutService = inject(PuiFlyoutService);

    onClick() {
        if (this.shouldClose()) {
            this._puiFlyoutService.closeRef();
        }
    }

    readonly shouldClose = input(true, { transform: booleanAttribute });
}

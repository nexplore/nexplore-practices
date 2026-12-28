import { DialogRef } from '@angular/cdk/dialog';
import { booleanAttribute, Directive, inject, input } from '@angular/core';

import { PuiFlyoutService } from './flyout.service';
import { closeDialog } from './modal.service';

@Directive({
    selector: 'button[puiFlyoutFooterAction], a[puiFlyoutFooterAction]',
    host: {
        '(click)': 'onClick()',
    },
})
export class PuiFlyoutFooterActionDirective {
    private readonly _puiFlyoutService = inject(PuiFlyoutService);
    private readonly _dialogRef = inject(DialogRef, { optional: true });

    onClick() {
        if (this.shouldClose()) {
            closeDialog(this._dialogRef, () => this._puiFlyoutService.closeRef());
        }
    }

    readonly shouldClose = input(true, { transform: booleanAttribute });
}

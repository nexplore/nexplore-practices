import { DialogRef } from '@angular/cdk/dialog';
import { booleanAttribute, Directive, inject, input } from '@angular/core';

import { closeDialog, PuiModalService } from './modal.service';

@Directive({
    selector: 'button[puiModalFooterAction], a[puiModalFooterAction]',
    host: {
        '(click)': 'onClick()',
    },
})
export class PuiModalFooterActionDirective {
    private readonly _puiModalService = inject(PuiModalService);
    private readonly _dialogRef = inject(DialogRef, { optional: true });

    onClick() {
        if (this.shouldClose()) {
            closeDialog(this._dialogRef, () => this._puiModalService.closeRef());
        }
    }

    readonly shouldClose = input(true, { transform: booleanAttribute });
}

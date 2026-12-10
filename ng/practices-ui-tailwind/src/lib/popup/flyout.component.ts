import { DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, booleanAttribute, Component, inject, input } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { PuiFlyoutService } from './flyout.service';
import { closeDialog } from './modal.service';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-flyout',
    templateUrl: 'flyout.component.html',
    imports: [TranslateModule],
    host: {
        class: 'pui-flyout',
    },
})
export class PuiFlyoutComponent {
    private readonly _puiFlyoutService = inject(PuiFlyoutService);
    private readonly _dialogRef = inject(DialogRef, { optional: true });

    readonly hideFooter = input(false, { transform: booleanAttribute });

    readonly buttonsAlignment = input<'start' | 'end'>('start');

    closeFlyout(): void {
        closeDialog(this._dialogRef, () => this._puiFlyoutService.closeRef());
    }
}

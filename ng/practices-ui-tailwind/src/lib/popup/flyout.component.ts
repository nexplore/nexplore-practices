import { DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, booleanAttribute, Component, ViewEncapsulation, inject, input } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { PuiFlyoutService } from './flyout.service';
import { closeDialog } from './modal.service';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-flyout',
    templateUrl: 'flyout.component.html',
    imports: [TranslateModule],
    encapsulation: ViewEncapsulation.None,
    styles: [
        // The following rule uses the :where() pseudo-class to match attribute selector, but keeping the low specificity, so it can be easily overriden.
        `
            @reference '../../styles.css';
            pui-flyout > *:where([puiFlyoutTitle]),
            pui-flyout-title {
                @apply text-h2 mx-6 mb-0 mt-6 font-light;
            }

            :where([puiFlyoutContent]) {
                @apply m-6;
            }
        `,
    ],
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

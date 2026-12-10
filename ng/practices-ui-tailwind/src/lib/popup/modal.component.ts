import { DialogRef } from '@angular/cdk/dialog';
import { booleanAttribute, ChangeDetectionStrategy, Component, inject, input, ViewEncapsulation } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { PuiIconCloseComponent } from '../icons/icon-close.component';
import { closeDialog, PuiModalService } from './modal.service';
import { PUIBE_MODAL_CONFIG, PuiModalConfig } from './types';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-modal',
    templateUrl: 'modal.component.html',
    imports: [TranslateModule, PuiIconCloseComponent],
    encapsulation: ViewEncapsulation.None,
    host: {
        '[class.pui-modal-content-scroll]': 'enableContentScroll()',
        '[class.flex]': 'enableContentScroll()',
        '[class.flex-col]': 'enableContentScroll()',
    },
    styles: [
        // The following rules use :where() to keep specificity low so consumers can override them easily.
        `
            @reference '../../styles.css';
            pui-modal > [part='title-bar'] > *:where([puiModalTitle]),
            pui-modal-title {
                @apply text-h2 mx-6 mb-0 mt-6 font-light;
            }

            pui-modal > *:where([puiModalSubtitle]),
            pui-modal-subtitle {
                @apply mx-6 text-base font-light not-italic;
            }

            :where([puiModalContent]) {
                @apply m-6;
            }

            :where(pui-modal.pui-modal-content-scroll > [puiModalContent]) {
                @apply m-0 min-h-0 flex-auto overflow-auto px-6;
            }
        `,
    ],
})
export class PuiModalComponent {
    private readonly _puiDialogService = inject(PuiModalService);
    private readonly _dialogRef = inject(DialogRef, { optional: true });

    private readonly config = inject<PuiModalConfig>(PUIBE_MODAL_CONFIG, { optional: true });

    readonly hideCloseButton = input(false, { transform: booleanAttribute });

    readonly hideDoubleDividerLine = input(false, { transform: booleanAttribute });

    readonly buttonsAlignment = input<'start' | 'end'>(this.config?.buttonsAlignment ?? 'start');

    /**
     * Lets the modal take its full given height so only `[puiModalContent]` scrolls while the title
     * and footer actions stay visible. Constrain the modal height via e.g. `class="h-[80vh]"` or `max-height`.
     */
    readonly enableContentScroll = input(false, { transform: booleanAttribute });

    closeModal(): void {
        closeDialog(this._dialogRef, () => this._puiDialogService.closeRef());
    }
}

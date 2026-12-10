import { DialogRef } from '@angular/cdk/dialog';
import { booleanAttribute, ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { PuiIconCloseComponent } from '../icons/icon-close.component';
import { closeDialog, PuiModalService } from './modal.service';
import { PUIBE_MODAL_CONFIG, PuiModalConfig } from './types';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-modal',
    templateUrl: 'modal.component.html',
    imports: [TranslateModule, PuiIconCloseComponent],
    host: {
        class: 'pui-modal',
        '[attr.data-content-scroll]': "enableContentScroll() ? 'true' : null",
    },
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

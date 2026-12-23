import { NgClass } from '@angular/common';
import { Component, inject, Input, ViewEncapsulation, ChangeDetectionStrategy } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { PuibeIconCloseComponent } from '../icons/icon-close.component';
import { PuibeModalService } from './modal.service';
import { PUIBE_MODAL_CONFIG, PuibeModalConfig } from './types';

@Component({
    standalone: true,
    selector: 'puibe-modal',
    templateUrl: 'modal.component.html',
    imports: [NgClass, TranslatePipe, PuibeIconCloseComponent],
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.Eager,
    styles: [
        // The following rule uses the :where() pseudo-class to match attribute selector, but keeping the low specificity, so it can be easily overriden.
        `
            @reference '../../../tailwind.css';

            puibe-modal > [part='title-bar'] > *:where([puibeModalTitle]),
            puibe-modal-title {
                @apply mx-6 mt-6 mb-0 text-h2 font-light;
            }

            puibe-modal > *:where([puibeModalSubtitle]),
            puibe-modal-subtitle {
                @apply mx-6 text-base font-light not-italic;
            }

            :where([puibeModalContent]) {
                @apply m-6;
            }
        `,
    ],
})
export class PuibeModalComponent {
    private readonly config = inject<PuibeModalConfig>(PUIBE_MODAL_CONFIG, { optional: true });

    @Input() public hideCloseButton = false;

    @Input() public hideDoubleDividerLine = false;

    @Input() public buttonsAlignment: 'start' | 'end' = this.config?.buttonsAlignment ?? 'start';

    constructor(private readonly _puibeDialogService: PuibeModalService) {}

    public closeModal(): void {
        this._puibeDialogService.closeRef();
    }
}

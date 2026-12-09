import { DialogModule } from '@angular/cdk/dialog';
import { NgModule } from '@angular/core';
import {
    PuiModalComponent,
    PuiModalContentDirective,
    PuiModalFooterActionDirective,
    PuiModalSubtitleComponent,
    PuiModalSubtitleDirective,
    PuiModalTitleComponent,
    PuiModalTitleDirective,
} from '.';

const DEFAULT_DIALOG_COMPONENTS = [
    PuiModalComponent,
    PuiModalTitleDirective,
    PuiModalSubtitleDirective,
    PuiModalContentDirective,
    PuiModalFooterActionDirective,
    PuiModalTitleComponent,
    PuiModalSubtitleComponent,
    DialogModule,
];

@NgModule({
    imports: DEFAULT_DIALOG_COMPONENTS,
    exports: DEFAULT_DIALOG_COMPONENTS,
})
export class PracticesTailwindDialogModule {}

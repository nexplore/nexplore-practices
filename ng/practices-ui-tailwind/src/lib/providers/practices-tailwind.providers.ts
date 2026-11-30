import { inject } from '@angular/core';
import { PracticesTailwindConfig, providePracticesTailwind as provideFoundation } from '../../foundation';
import { PUIBE_DIALOG_PRESETS } from '../popup/action-dialog.types';
import { PuiActionDialogService } from '../popup/action-dialog.service';

export function providePracticesTailwind(config?: PracticesTailwindConfig) {
    return provideFoundation({
        confirmDiscardChanges: () =>
            inject(PuiActionDialogService).showAsync(PUIBE_DIALOG_PRESETS.confirmDiscardUnsavedChanges(true)),
        ...config,
    });
}

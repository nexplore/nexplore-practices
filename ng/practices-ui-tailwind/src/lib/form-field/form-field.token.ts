import { InjectionToken } from '@angular/core';
import type { PuiFormFieldComponent } from './form-field.component';

export const PUI_LABEL_FIELD = new InjectionToken<
    Pick<PuiFormFieldComponent, 'effectiveLabelPlacement' | 'shouldShowLabelAboveField'>
>('PUI_LABEL_FIELD');

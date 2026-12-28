import { InjectionToken } from '@angular/core';
import type { PuiCheckboxGroupComponent } from './checkbox-group.component';

export const PUI_CHECKBOX_GROUP = new InjectionToken<Pick<PuiCheckboxGroupComponent, 'id' | 'markAsTouched'>>(
    'PUI_CHECKBOX_GROUP'
);

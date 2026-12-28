import { InjectionToken } from '@angular/core';
import type { PuiRadioButtonGroupComponent } from './radio-button-group.component';

export const PUI_RADIO_BUTTON_GROUP = new InjectionToken<
    Pick<
        PuiRadioButtonGroupComponent,
        'groupName' | 'disabled' | 'isRequired' | 'displayAsInvalid' | 'isSelected' | 'select' | 'markAsTouched'
    >
>('PUI_RADIO_BUTTON_GROUP');

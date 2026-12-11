import { InjectionToken } from '@angular/core';

export type PuiModalConfig = {
    buttonsAlignment?: 'start' | 'end';
};

export const PUI_MODAL_CONFIG = new InjectionToken<PuiModalConfig>('PUI_MODAL_CONFIG');

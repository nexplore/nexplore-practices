import { InjectionToken, Provider } from '@angular/core';
import {
    providePuiFormFieldConfig,
    PUI_FORM_FIELD_CONFIG,
    PuiFormFieldConfig,
    PuiFormStateConfig,
} from '@nexplore/practices-ng-forms/signal-forms';

/**
 * Label placement style for `pui-form-field`.
 * - `'stacked'` (default): label sits in normal flow above the input control.
 * - `'floating'`: label overlaps the top border of the control when active and serves as placeholder when empty.
 */
export type PuiFormFieldLabelPlacement = 'stacked' | 'floating';

export type FormConfig = Partial<PuiFormFieldConfig> &
    Partial<PuiFormStateConfig> & {
        /**
         * Label placement for `pui-form-field`. Defaults to `'stacked'`.
         */
        labelPlacement?: PuiFormFieldLabelPlacement;

        /**
         * Whether to show the "optional" badge on non-required fields.
         * Defaults to `true` when `labelPlacement` is `'floating'` and `false` when `'stacked'`.
         */
        showOptionalBadge?: boolean;

        /**
         * If true, the search icon will be used for searchable select fields instead of the arrow icon.
         */
        useSearchIconIfSelectSearchable?: boolean;

        /**
         * If true, readonly form fields will have a small label text style by default.
         */
        useSmallTextForReadonlyLabel?: boolean;
    };

export const FORM_CONFIG = PUI_FORM_FIELD_CONFIG as InjectionToken<FormConfig>;

export function providePuiFormConfig(config: Partial<FormConfig>): Provider {
    return providePuiFormFieldConfig(config);
}

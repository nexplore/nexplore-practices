import { DOCUMENT } from '@angular/common';
import { inject, Provider } from '@angular/core';
import { provideDirtyGuard } from '@nexplore/practices-ng-dirty-guard';
import { provideFormStateConfig } from '@nexplore/practices-ng-forms';
import { FORM_CONFIG, FormConfig } from './lib/form/form.config';
import { PUIBE_MODAL_CONFIG, PuiModalConfig } from './lib/popup/types';

export type PracticesTailwindConfig = {
    /**
     * Configure theme and functionality aspects of formular related components and services
     */
    forms?: FormConfig;

    /**
     * The config to use for the FormFieldServices.
     *
     * @deprecated Use `forms`
     */
    formFieldServiceConfig?: FormConfig;

    /**
     * Configure theme and functionality aspects of modal related components and services
     */
    modals?: PuiModalConfig;
    confirmDiscardChanges?: () => boolean | Promise<boolean>;
};

export const providePracticesTailwind = (config?: PracticesTailwindConfig): Provider[] => {
    const providers: Provider[] = [
        provideDirtyGuard({
            evaluateDiscardChangesAsyncHandler:
                config?.confirmDiscardChanges ??
                (() => inject(DOCUMENT).defaultView?.confirm('Discard unsaved changes?') ?? false),
        }),
    ];

    if (config?.forms ?? config?.formFieldServiceConfig) {
        providers.push({
            provide: FORM_CONFIG,
            useValue: config.forms ?? config.formFieldServiceConfig,
        });
    }

    if (config?.forms && (config?.forms.invalidElementSelector || config?.forms.dirtyElementSelector)) {
        providers.push(provideFormStateConfig(config.forms));
    }

    if (config?.modals) {
        providers.push({
            provide: PUIBE_MODAL_CONFIG,
            useValue: config.modals,
        });
    }

    return providers;
};

export { FORM_CONFIG, providePuiFormConfig, type FormConfig } from './lib/form/form.config';
export { PUIBE_MODAL_CONFIG, type PuiModalConfig } from './lib/popup/types';
export { PRACTICES_TAILWIND_TRANSLATIONS, PracticesTailwindTranslateLoader } from './foundation-translations';

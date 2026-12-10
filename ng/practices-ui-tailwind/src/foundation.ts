import { DOCUMENT } from '@angular/common';
import { inject, Provider } from '@angular/core';
import { provideDirtyGuard } from '@nexplore/practices-ng-dirty-guard';
import { provideFormStateConfig } from '@nexplore/practices-ng-forms/signal-forms';
import { FormConfig, providePuiFormConfig } from './lib/form/form.config';
import { PUIBE_MODAL_CONFIG, PuiModalConfig } from './lib/popup/types';
import { SELECTION_CONFIG, SelectionConfig } from './lib/selection/selection.config';

export type PracticesTailwindConfig = {
    /**
     * Configure theme and functionality aspects of formular related components and services
     */
    forms?: FormConfig;

    /**
     * Configure theme and functionality aspects of modal related components and services
     */
    modals?: PuiModalConfig;

    /**
     * Configure selection directives and components (e.g. `puiSelection` or selectable `puiTable`)
     */
    selection?: SelectionConfig;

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

    if (config?.forms) {
        // Merged with the defaults, so a partial config is enough
        providers.push(providePuiFormConfig(config.forms));
    }

    if (config?.forms && (config.forms.invalidElementSelector || config.forms.dirtyElementSelector)) {
        providers.push(provideFormStateConfig(config.forms));
    }

    if (config?.modals) {
        providers.push({
            provide: PUIBE_MODAL_CONFIG,
            useValue: config.modals,
        });
    }

    if (config?.selection) {
        providers.push({
            provide: SELECTION_CONFIG,
            useValue: config.selection,
        });
    }

    return providers;
};

export { FORM_CONFIG, providePuiFormConfig, type FormConfig } from './lib/form/form.config';
export { PUIBE_MODAL_CONFIG, type PuiModalConfig } from './lib/popup/types';
export { SELECTION_CONFIG, type SelectionConfig } from './lib/selection/selection.config';
export { PRACTICES_TAILWIND_TRANSLATIONS, PracticesTailwindTranslateLoader } from './foundation-translations';

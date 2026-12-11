import { DOCUMENT } from '@angular/common';
import { inject, Provider } from '@angular/core';
import { provideDirtyGuard } from '@nexplore/practices-ng-dirty-guard';
import { provideFormStateConfig } from '@nexplore/practices-ng-forms/signal-forms';
import { FormConfig, providePuiFormConfig } from './lib/form/form.config';
import { provideIconResolver, provideIcons, PuiIconMap, PuiIconResolver } from './lib/icons/icon-registry';
import { PUIBE_MODAL_CONFIG, PuiModalConfig } from './lib/popup/types';
import { SELECTION_CONFIG, SelectionConfig } from './lib/selection/selection.config';

export type PuiIconsConfigEntry = PuiIconMap | PuiIconResolver | Provider;
export type PuiIconsConfig = PuiIconsConfigEntry | readonly PuiIconsConfigEntry[];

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

    /**
     * Register icon packs, icon maps, or custom resolvers (composed in order; later entries override earlier ones).
     * Accepts a pack provider (e.g. `provideLucideIcons()`), a `PuiIconMap`, a `PuiIconResolver`, or an array of them.
     */
    icons?: PuiIconsConfig;

    confirmDiscardChanges?: () => boolean | Promise<boolean>;
};

function isProviderEntry(entry: PuiIconsConfigEntry): entry is Provider {
    return typeof entry === 'object' && entry !== null && ('provide' in entry || Array.isArray(entry));
}

function toIconProviders(entry: PuiIconsConfigEntry): Provider[] {
    if (isProviderEntry(entry)) {
        return Array.isArray(entry) ? [...entry] : [entry];
    }
    if (typeof entry === 'function') {
        return provideIconResolver(entry as PuiIconResolver);
    }
    return provideIcons(entry);
}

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

    if (config?.icons) {
        const entries: readonly PuiIconsConfigEntry[] = Array.isArray(config.icons)
            ? isProviderArray(config.icons)
                ? [config.icons]
                : config.icons
            : [config.icons];
        for (const entry of entries) {
            providers.push(...toIconProviders(entry));
        }
    }

    return providers;
};

function isProviderArray(value: readonly unknown[]): value is Provider[] {
    return (
        value.length > 0 &&
        value.some((item) => typeof item === 'object' && item !== null && 'provide' in item)
    );
}

export { FORM_CONFIG, providePuiFormConfig, type FormConfig } from './lib/form/form.config';
export { PUI_ICON_NAMES, type PuiBuiltInIconName, type PuiIconName } from './lib/icons/icon-names';
export {
    normalizeIconDefinition,
    provideIconResolver,
    provideIcons,
    PUI_ICON_RESOLVERS,
    PuiIconRegistry,
    type PuiComponentIconDefinition,
    type PuiIconDefinition,
    type PuiIconInput,
    type PuiIconMap,
    type PuiIconResolver,
    type PuiSpriteIconDefinition,
    type PuiSvgIconDefinition,
    type PuiUrlIconDefinition,
} from './lib/icons/icon-registry';
export { PUIBE_MODAL_CONFIG, type PuiModalConfig } from './lib/popup/types';
export { SELECTION_CONFIG, type SelectionConfig } from './lib/selection/selection.config';
export { PRACTICES_TAILWIND_TRANSLATIONS, PracticesTailwindTranslateLoader } from './foundation-translations';

import { DOCUMENT } from '@angular/common';
import { inject, Provider, Signal } from '@angular/core';
import { provideDirtyGuard } from '@nexplore/practices-ng-dirty-guard';
import { provideFormStateConfig } from '@nexplore/practices-ng-forms/signal-forms';
import { FormConfig, providePuiFormConfig } from './lib/form/form.config';
import { provideIconResolver, provideIcons, PuiIconMap, PuiIconResolver } from './lib/icons/icon-registry';
import { provideLabels, provideLocale, PuiLabelResolver, PuiLabelsMap } from './lib/labels/labels';
import { PUI_MODAL_CONFIG, PuiModalConfig } from './lib/popup/types';
import { SELECTION_CONFIG, SelectionConfig } from './lib/selection/selection.config';

export type PuiIconsConfigEntry = PuiIconMap | PuiIconResolver | Provider;
export type PuiIconsConfig = PuiIconsConfigEntry | readonly PuiIconsConfigEntry[];
export type PuiLabelsConfig = PuiLabelsMap | Signal<PuiLabelsMap> | Signal<PuiLabelResolver>;

export type PracticesTailwindConfig = {
    /**
     * Configure theme and functionality aspects of form-related components and services.
     */
    forms?: FormConfig;

    /**
     * Configure theme and functionality aspects of modal-related components and services.
     */
    modals?: PuiModalConfig;

    /**
     * Configure selection directives and components (e.g. `puiSelection` or selectable tables).
     */
    selection?: SelectionConfig;

    /**
     * Register icon packs, icon maps, or custom resolvers (composed in order; later entries override earlier ones).
     * Accepts a pack provider (e.g. `provideLucideIcons()`), a `PuiIconMap`, a `PuiIconResolver`, or an array of them.
     */
    icons?: PuiIconsConfig;

    /**
     * Override built-in UI labels with a partial map, a reactive `Signal<PuiLabelsMap>`, or a `Signal<PuiLabelResolver>`.
     */
    labels?: PuiLabelsConfig;

    /**
     * Set a static or reactive BCP-47 locale tag (e.g. `'en-US'`, `'de-CH'`) for date formatting and locale-aware helpers.
     */
    locale?: string | Signal<string>;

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
            provide: PUI_MODAL_CONFIG,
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

    if (config?.labels) {
        providers.push(...provideLabels(config.labels));
    }

    if (config?.locale !== undefined) {
        providers.push(...provideLocale(config.locale));
    }

    return providers;
};

function isProviderArray(value: readonly unknown[]): value is Provider[] {
    return value.length > 0 && value.some((item) => typeof item === 'object' && item !== null && 'provide' in item);
}

export {
    FORM_CONFIG,
    providePuiFormConfig,
    type FormConfig,
    type PuiFormFieldLabelPlacement,
} from './lib/form/form.config';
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
export { PuiButtonDirective } from './lib/button/button.directive';
export { PuiIconComponent } from './lib/icons/icon.component';
export * from './lib/feedback/contracts';
export * from './lib/feedback/controller';
export * from './lib/feedback/providers';
export * from './lib/feedback/sources';
export * from './lib/feedback/http';
export * from './lib/feedback/sinks';
export * from './lib/feedback/capture';
export * from './lib/feedback/directives';
export * from './lib/feedback/picker';
export * from './lib/feedback/screenshot';
export * from './lib/feedback/flow';
export * from './lib/feedback/webmcp';
export * from './lib/mobile-shell/mobile-shell';
export * from './lib/bottom-nav/bottom-nav';
export * from './lib/action-bar/action-bar';
export * from './lib/split-shell/split-shell';
export * from './lib/gestures/gestures';
export * from './lib/virtual-list/virtual-list';
export * from './lib/panes/panes';
export * from './lib/workspace-shell/workspace-shell';
export * from './lib/chat/contracts';
export * from './lib/chat/controller';
export { snapshotPuiToolInput } from './lib/chat/transcript';
export * from './lib/chat/sources';
export * from './lib/chat/parts';
export * from './lib/chat/message-actions';
export * from './lib/chat/header';
export * from './lib/chat/model-picker';
export * from './lib/chat/prompt';
export * from './lib/chat/viewport';
export * from './lib/chat/workspace';
export * from './lib/change-review/drafts';
export * from './lib/change-review/diff';
export * from './lib/change-review/change-review';
export * from './lib/change-review/change-set-dto';
export * from './lib/change-review/batch-review';
export * from './lib/actions/action';
export * from './lib/actions/registry';
export * from './lib/actions/confirmation';
export * from './lib/actions/activity';
export * from './lib/actions/webmcp';
export * from './lib/shortcuts/shortcuts';
export * from './lib/command-palette/command-palette';
export * from './lib/desktop-menu/desktop-menu';
export * from './lib/toolbar/toolbar';
export * from './lib/range-select/range-select';
export * from './lib/inline-edit/inline-edit';
export * from './lib/notification-center/notification-center';
export * from './lib/navigation-core/navigation-core';
export * from './lib/shell-core/shell-core';
export * from './lib/sheet/sheet';
export * from './lib/sidebar/sidebar';
export * from './lib/sidebar-shell/sidebar-shell';
export * from './lib/topnav-shell/topnav-shell';
export * from './lib/docs-shell/docs-shell';
export * from './lib/nav-link/nav-link';
export * from './lib/nav-tree/nav-tree';
export * from './lib/nav-tree/nav-list';
export * from './lib/menubar/menubar';
export * from './lib/toc/toc';
export * from './lib/wizard-shell/wizard-shell';
export * from './lib/toaster/toaster';
export { PuiToastComponent } from './lib/toast/toast.component';
export { PuiExpansionPanelComponent } from './lib/expansion-panel/expansion-panel.component';
export { type IconDirection, type IconDirectionInput, IconSize, type IconSizeInput } from './lib/icons/icon.interface';
export { PuiLabelPipe } from './lib/labels/label.pipe';
export {
    createMapLabelResolver,
    injectLabel,
    interpolateLabel,
    provideLabels,
    provideLocale,
    PUI_DEFAULT_LABELS,
    PUI_LABELS,
    PUI_LOCALE,
    type PuiBuiltInLabelKey,
    type PuiLabelKey,
    type PuiLabelParams,
    type PuiLabelResolver,
    type PuiLabelsMap,
} from './lib/labels/labels';
export { PuiBreadcrumbComponent, type PuiBreadcrumbItem } from './lib/breadcrumb/breadcrumb.component';
export { PuiBreadcrumbItemComponent } from './lib/breadcrumb/item/breadcrumb-item.component';
export { PuiContainerDirective } from './lib/common/container.directive';
export { PUI_MODAL_CONFIG, type PuiModalConfig } from './lib/popup/types';
export { RouterUtilService } from './lib/router-util.service';
export { SELECTION_CONFIG, type SelectionConfig } from './lib/selection/selection.config';
export { PUI_BREAKPOINT_MAX_W_LG } from './lib/util/constants';
export type { LinkRel, LinkTarget, PuiMetaRoute, PuiMetaRoutes } from './lib/util/meta-route';
export { PuiObserveSizeDirective } from './lib/util/observe-size.directive';
export {
    applyParameterizedUrlSegmentToPathTemplate,
    applyParamsToUrl,
    applyUrlParams,
    collectRouteParams,
    getHrefRelativePath,
    getRoutesForUrl,
    getWindowHrefRelativePath,
    normalizeUrlForComparision,
    routerLinkToString,
    type PuiMetaRouteMatch,
} from './lib/util/router.utils';
export { PuiStickyDirective } from './lib/util/sticky.directive';
export { compareUrlWithWildcards, setHostAttr } from './lib/util/utils';

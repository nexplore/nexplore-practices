/*
 * Public API Surface of practices-ui-tailwind
 */
export * from './lib/navigation-core/navigation-core';
export * from './lib/change-review/change-set-dto';
export * from './lib/change-review/batch-review';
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
export * from './lib/shell-core/shell-core';
export * from './lib/adaptive-layout/adaptive-layout';
export * from './lib/sheet/sheet';
export * from './lib/sheet/dialog-viewport.directive';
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
export * from './lib/mobile-shell/mobile-shell';
export * from './lib/bottom-nav/bottom-nav';
export * from './lib/split-shell/split-shell';
export * from './lib/action-bar/action-bar';
export * from './lib/gestures/gestures';
export * from './lib/virtual-list/virtual-list';
export * from './lib/panes/panes';
export * from './lib/workspace-shell/workspace-shell';
export * from './lib/actions/action';
export * from './lib/actions/webmcp';
export * from './lib/actions/registry';
export * from './lib/actions/confirmation';
export * from './lib/actions/activity';
export * from './lib/shortcuts/shortcuts';
export * from './lib/command-palette/command-palette';
export * from './lib/desktop-menu/desktop-menu';
export * from './lib/toolbar/toolbar';
export * from './lib/range-select/range-select';
export * from './lib/choice/choice';
export * from './lib/toggle-group/toggle-group';
export * from './lib/segmented-control/segmented-control';
export * from './lib/selectable-list/selectable-list';
export * from './lib/inline-edit/inline-edit';
export * from './lib/notification-center/notification-center';
export * from './lib/badge/badge.component';
export * from './lib/breadcrumb/breadcrumb.component';
export * from './lib/breadcrumb/item/breadcrumb-item.component';
export * from './lib/card/card.component';

export * from './lib/common-constants';

export { PuiReadonlyDirective } from '@nexplore/practices-ng-forms';
export * from './lib/common/container.directive';
export * from './lib/common/detail-page.directive';
export * from './lib/common/two-column-container.component';

export * from './lib/expansion-panel/expansion-panel.component';
export * from './lib/panel/panel.component';
export * from './lib/separator/separator.component';
export * from './lib/timeline/timeline-item/timeline-item.component';
export * from './lib/timeline/timeline.component';

export * from './lib/two-column-nav/two-column-nav.component';

export * from './lib/button/button-spinner.component';
export * from './lib/button/button.directive';

export { PuiClickCommandDirective } from '@nexplore/practices-ng-commands';

export * from './lib/dropdown-button/dropdown-button.component';

export * from './lib/selection';

export * from './lib/table';

export * from './lib/form-field/form-field.component';
export * from './lib/form-field/form-field.service';
export * from './lib/form-field/label.directive';
export * from './lib/form-field/notice.directive';

export * from './lib/readonly-label-value/readonly-label-value.component';

export * from './lib/form/form.config';
export * from './lib/form/form.directive';

export * from './lib/file-input/file-input.directive';

export * from './lib/input/input.directive';

export * from './lib/skip-link/skip-link.component';

export * from './lib/select/select-option.component';
export * from './lib/select/select-view-source';
export * from './lib/combobox/combobox-option.directive';
export * from './lib/combobox/combobox.component';
export * from './lib/select/select.directive';

export * from './lib/util/meta-route';

export * from './lib/tabs/tabs.component';

export * from './lib/step-box/step-box.component';

export * from './lib/date-input/calendar-picker-anchor.directive';
export * from './lib/date-input/calendar-picker-input.directive';
export * from './lib/date-input/calendar/calendar.component';
export * from './lib/date-input/date-input.directive';
export * from './lib/date-input/month-input.directive';
export * from './lib/date-input/year-input.directive';

export * from './lib/tooltip/tooltip.component';

export * from './lib/radio-button/radio-button-group.component';
export * from './lib/radio-button/radio-button.component';

export * from './lib/checkbox/checkbox-group.component';
export * from './lib/checkbox/checkbox.component';

export * from './lib/toast/toast-action.directive';
export * from './lib/toast/toast.component';

export * from './lib/icons/icon-enumeration.component';
export * from './lib/icons/icon-names';
export * from './lib/icons/icon-registry';
export * from './lib/icons/icon.component';
export * from './lib/icons/icon.interface';

export * from './lib/labels/label.pipe';
export * from './lib/labels/labels';

export * from './lib/popup/action-dialog.service';
export * from './lib/popup/action-dialog.types';
export * from './lib/popup/flyout-content.directive';
export * from './lib/popup/flyout-footer-action.directive';
export * from './lib/popup/flyout-title.directive';
export * from './lib/popup/flyout.component';
export * from './lib/popup/flyout.service';
export * from './lib/popup/modal-content.directive';
export * from './lib/popup/modal-footer-action.directive';
export * from './lib/popup/modal-subtitle.directive';
export * from './lib/popup/modal-title.directive';
export * from './lib/popup/modal.component';
export * from './lib/popup/modal.service';
export { PUI_MODAL_CONFIG } from './lib/popup/types';
export * from './lib/side-overlay-panel/side-overlay-panel.service';

export * from './lib/router-util.service';

export * from './lib/providers/practices-tailwind.providers';

export * from './lib/util/hide-if-empty-text.directive';
export * from './lib/util/observe-screen-position.directive';
export * from './lib/util/observe-scroll-position.directive';
export * from './lib/util/observe-size.directive';
export * from './lib/util/sticky.directive';

export * from './lib/util/add-title-if-ellipsis.directive';
export * from './lib/util/constants';
export * from './lib/util/utils';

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

import { inject, InjectionToken, LOCALE_ID, Provider, Signal, signal, computed, isSignal } from '@angular/core';

/**
 * Default English labels used by `@nexplore/practices-ui-tailwind` components.
 *
 * Applications work out of the box with zero external i18n packages. Override individual labels or
 * plug in any reactive i18n store via `provideLabels()`, or bridge `@ngx-translate/core` via
 * `provideTranslateLabels()` from `@nexplore/practices-ui-tailwind/translate`.
 */
export const PUI_DEFAULT_LABELS = {
    'Practices.Chat_user': 'You',
    'Practices.Chat_assistant': 'Assistant',
    'Practices.Chat_log': 'Conversation',
    'Practices.Chat_reasoning': 'Reasoning',
    'Practices.Chat_sources': 'Sources',
    'Practices.Chat_suggestions': 'Try a prompt',
    'Practices.Chat_send': 'Send',
    'Practices.Chat_copy': 'Copy message',
    'Practices.Chat_copied': 'Copied',
    'Practices.Chat_copyFailed': 'Couldn’t copy. Select the text to copy it manually.',
    'Practices.Chat_edit': 'Edit message',
    'Practices.Chat_sendEdit': 'Send edit',
    'Practices.Chat_cancelEdit': 'Cancel',
    'Practices.Chat_retry': 'Ask again',
    'Practices.Chat_versions': 'Message versions',
    'Practices.Chat_position': 'Version {{index}} of {{count}}',
    'Practices.Chat_previous': 'Previous version',
    'Practices.Chat_next': 'Next version',
    'Practices.Chat_hideView': 'Hide result',
    'Practices.Chat_showView': 'Show result',
    'Practices.Chat_pin': 'Pin to side',
    'Practices.Chat_float': 'Float chat',
    'Practices.Chat_left': 'Move chat left',
    'Practices.Chat_right': 'Move chat right',
    'Practices.Chat_full': 'Full page',
    'Practices.Chat_minimize': 'Minimize chat',
    'Practices.Chat_stop': 'Stop',
    'Practices.Chat_prompt': 'Message',
    'Practices.Chat_model': 'Model',
    'Practices.Chat_chooseModel': 'Choose a model',
    'Practices.Chat_latest': 'Latest message',
    'Practices.Chat_resize': 'Resize chat with the arrow keys. Press Enter to reset.',
    'Practices.Chat_input': 'Arguments',
    'Practices.Chat_requestDetails': 'Request details',
    'Practices.Chat_review': 'Confirm action',
    'Practices.Chat_output': 'Result',
    'Practices.Chat_confirm': '{{name}}?',
    'Practices.Chat_allow': 'Allow once',
    'Practices.Chat_deny': 'Decline',
    'Practices.Chat_queued': 'Queued',
    'Practices.Chat_running': 'Running a tool',
    'Practices.Chat_complete': 'Completed',
    'Practices.Chat_declined': 'Declined',
    'Practices.Chat_cancelled': 'Cancelled',
    'Practices.Chat_error': 'Something went wrong. Try again.',
    'Practices.Chat_approval': 'Waiting for your decision',
    'Practices.Chat_idle': 'Reply complete',
    'Practices.Chat_stopped': 'Stopped',
    'Practices.Chat_streaming': 'Writing a reply',
    'Practices.Chat_toolError': 'Tool call failed',
    'Practices.Chat_linkRequest': 'Open this external link?',
    'Practices.Chat_linkOpen': 'Open link',
    'Practices.Chat_interactive': 'Interactive',
    'Practices.Chat_resume': 'Resume review',
    'Practices.Chat_expandView': 'Expand tool view',
    'Practices.Chat_view': 'Interactive view',
    'Practices.Chat_viewError': 'This view could not be opened.',
    'Practices.Chat_viewLoading': 'Opening tool view…',
    'Practices.Chat_viewAction': 'The view wants to run {{name}}.',
    'Practices.Agent_agent': 'Agent',
    'Practices.Agent_activity': 'Action history',
    'Practices.Agent_empty': 'No actions yet.',
    'Practices.Agent_user': 'You',
    'Practices.Agent_palette': 'Command palette',
    'Practices.Agent_shortcut': 'Keyboard shortcut',
    'Practices.Agent_agent-webmcp': 'Browser assistant',
    'Practices.Agent_agent-mcp': 'Embedded app',
    'Practices.Agent_agent-chat': 'Chat assistant',
    'Practices.Agent_running': 'Running',
    'Practices.Agent_review': 'Awaiting approval',
    'Practices.Agent_applied': 'Completed',
    'Practices.Agent_skipped': 'Skipped',
    'Practices.Agent_applying': 'Applying…',
    'Practices.Agent_failed': 'Failed',
    'Practices.Agent_cancelled': 'Cancelled',
    'Practices.Agent_approve': 'Approve',
    'Practices.Agent_clearAll': 'Clear all',
    'Practices.Agent_selectAll': 'Select all',
    'Practices.Agent_approveAll': 'Approve all',
    'Practices.Agent_approveSelected': 'Approve selection',
    'Practices.Agent_retry': 'Retry',
    'Practices.Agent_retryRow': 'Retry {{name}}',
    'Practices.Agent_cancel': 'Cancel',
    'Practices.Agent_done': 'Done',
    'Practices.Agent_selected': '{{count}} of {{total}} selected',
    'Practices.Agent_result': '{{count}} applied · {{failed}} failed',
    'Practices.Review_count': '{{count}} properties changed',
    'Practices.Review_one': '1 property changed',
    'Practices.Review_include': 'Include {{name}}',
    'Practices.Review_add': 'Add',
    'Practices.Review_update': 'Update',
    'Practices.Review_remove': 'Remove',
    'Practices.Choices_filter': 'Filter options',
    'Practices.Choices_all': 'Select all shown',
    'Practices.Choices_showAll': 'Show all',
    'Practices.Choices_review': 'Review selected',
    'Practices.Choices_empty': 'No matching options.',
    'Practices.Feedback_title': 'Feedback',
    'Practices.Feedback_readTool': 'Read redacted, reviewed context as untrusted data.',
    'Practices.Feedback_draftTool': 'Open a visible feedback draft without sending it.',
    'Practices.Feedback_submitTool': 'Wait for the person to confirm or cancel their feedback.',
    'Practices.Feedback_message': 'What happened?',
    'Practices.Feedback_hint': 'What did you expect to see?',
    'Practices.Feedback_details': 'Page details',
    'Practices.Feedback_none': 'No details included',
    'Practices.Feedback_public': 'Opens a draft. Nothing is public until you post it on GitHub.',
    'Practices.Feedback_open': 'Open GitHub draft',
    'Practices.Feedback_preview': 'Exact report',
    'Practices.Feedback_working': 'Preparing screenshot…',
    'Practices.Feedback_retry': 'Back to your note',
    'Practices.Feedback_agent': 'Drafted by an agent. Check everything before confirming.',
    'Practices.Feedback_pick': 'Pick an area',
    'Practices.Feedback_repick': 'Change area',
    'Practices.Feedback_remove': 'Remove',
    'Practices.Feedback_pickHint': 'Choose an element or drag an area. Arrows navigate, Enter selects, Escape cancels.',
    'Practices.Feedback_capture': 'Add screenshot',
    'Practices.Feedback_unavailable': 'No screenshot available.',
    'Practices.Feedback_share': 'Share this tab instead',
    'Practices.Feedback_blackoutHint':
        'Drag to black out details. Enter covers the selection. Arrows move it, Shift + arrows resize it.',
    'Practices.Feedback_snap': 'Cover selection',
    'Practices.Feedback_undo': 'Undo',
    'Practices.Feedback_attach': 'Include screenshot',
    'Practices.Feedback_include': 'Include in report',
    'Practices.Feedback_route': 'Page address',
    'Practices.Feedback_viewport': 'Display and language',
    'Practices.Feedback_version': 'App version',
    'Practices.Feedback_console': 'Console and errors',
    'Practices.Feedback_network': 'Failed requests',
    'Practices.Feedback_logging': 'Application logs',
    'Practices.Feedback_element': 'Selected area',
    'Practices.Feedback_destination': 'Destination',
    'Practices.Feedback_github': 'Public GitHub issue draft',
    'Practices.Feedback_clipboard': 'Copy text',
    'Practices.Feedback_download': 'Download JSON',
    'Practices.Feedback_mailto': 'Email draft',
    'Practices.Feedback_review': 'Review feedback',
    'Practices.Feedback_confirm': 'Confirm',
    'Practices.Feedback_edit': 'Edit',
    'Practices.Feedback_handoff': 'Review the draft in the other app before sending.',
    'Practices.Feedback_sent': 'Feedback sent.',
    'Practices.Feedback_copied': 'Report text copied.',
    'Practices.Feedback_downloaded': 'Download requested.',
    'Practices.Feedback_failed': 'Could not complete the report. Edit or try another destination.',
    'Practices.Feedback_manual': 'Clipboard unavailable. Download the report to keep the full details.',
    'Practices.Feedback_tooLong': 'Report does not fit. Choose copy or download instead.',
    'Practices.Feedback_pasteImage': 'Paste the copied image into the GitHub draft before submitting.',
    'Practices.Feedback_pasteText': 'The draft was shortened. Replace its body with the full text from your clipboard.',
    'Practices.Blocks_searchFailed': 'Search unavailable',
    'Practices.Blocks_clear': 'Clear all',
    'Practices.Blocks_commands': 'Commands',
    'Practices.Blocks_documents': 'Documents',
    'Practices.Blocks_noDocuments': 'No open documents',
    'Practices.Blocks_splitRight': 'Split right',
    'Practices.Blocks_splitLeft': 'Split left',
    'Practices.Blocks_splitUp': 'Split up',
    'Practices.Blocks_splitDown': 'Split down',
    'Practices.Blocks_moveTo': 'Move to group',
    'Practices.Blocks_join': 'Join all groups',
    'Practices.Blocks_edit': 'Edit',
    'Practices.Blocks_empty': 'No results',
    'Practices.Blocks_failed': 'Could not save',
    'Practices.Blocks_toggleSidebar': 'Toggle sidebar',
    'Practices.Blocks_help': 'Keyboard shortcuts',
    'Practices.Blocks_modified': 'Modified',
    'Practices.Blocks_pin': 'Pin',
    'Practices.Blocks_pinned': 'Pinned',
    'Practices.Blocks_read': 'Mark as read',
    'Practices.Blocks_recent': 'Recent',
    'Practices.Blocks_save': 'Save',
    'Practices.Blocks_search': 'Search',
    'Practices.Blocks_undo': 'Undo',
    'Practices.Blocks_unpin': 'Unpin',
    'Practices.Blocks_actions': 'Actions',
    'Practices.Blocks_list': 'List',
    'Practices.Blocks_refresh': 'Refresh',
    'Practices.Blocks_release': 'Release to refresh',
    'Practices.Blocks_resize': 'Resize',
    'Practices.Blocks_back': 'Back',
    'Practices.Blocks_close': 'Close',
    'Practices.Blocks_finish': 'Finish',
    'Practices.Blocks_menu': 'Menu',
    'Practices.Blocks_more': 'More',
    'Practices.Blocks_nav': 'Navigation',
    'Practices.Blocks_next': 'Next',
    'Practices.Blocks_stepCount': '{{index}} of {{count}}',
    'Practices.Blocks_checking': 'Checking your answers…',
    'Practices.Blocks_skipStep': 'Skip',
    'Practices.Blocks_stepInvalid': 'Check the answers on this step before continuing.',
    'Practices.Blocks_notifications': 'Notifications',
    'Practices.Blocks_skip': 'Skip to content',
    'Practices.Blocks_toc': 'On this page',
    'Practices.Labels_Optional': 'optional',
    'Practices.Labels_Pending': 'loading',
    'Practices.Labels_DatePicker_Placeholder': 'DD.MM.YYYY',
    'Practices.Labels_DatePicker_Placeholder_Month': 'MM.YYYY',
    'Practices.Labels_DatePicker_Placeholder_Year': 'YYYY',
    'Practices.Labels_DatePicker_SelectedDate': 'Selected date:',
    'Practices.Labels_DatePicker_NoSelectedDate': 'No date selected.',
    'Practices.Labels_DatePicker_NoSelectedDate_Month': 'No month selected.',
    'Practices.Labels_DatePicker_NoSelectedDate_Year': 'No year selected.',
    'Practices.Labels_DatePicker_Open': 'Open calendar',
    'Practices.Labels_DatePicker_Calendar': 'Calendar',
    'Practices.Labels_DatePicker_Calendarweek': 'Calendar week',
    'Practices.Labels_DatePicker_CalendarweekShort': 'CW',
    'Practices.Labels_DatePicker_Max': 'Maximum',
    'Practices.Labels_DatePicker_Min': 'Minimum',
    'Practices.Labels_DatePicker_NextMonth': 'Next month',
    'Practices.Labels_DatePicker_NextYear': 'Next year',
    'Practices.Labels_DatePicker_PrevMonth': 'Previous month',
    'Practices.Labels_DatePicker_PrevYear': 'Previous year',
    'Practices.Labels_DatePicker_ChangeViewYear': 'Switch to year view',
    'Practices.Labels_DatePicker_ChangeViewMonth': 'Switch to month view',
    'Practices.Labels_DatePicker_ChangeToday': 'Go to today',
    'Practices.Labels_DatePicker_Input_Format': 'Input format: {{format}}.',
    'Practices.Labels_DatePicker_Input_Keyboard': 'Press "Enter" or "Space" to open a calendar.',
    'Practices.Labels_DatePicker_KeyboardSubmit':
        'Press "Enter" or "Space" to enter the selected date and close the calendar.',
    'Practices.Labels_DatePicker_HelpDescription':
        'Use the arrow keys to move between days. Hold "PageUp/PageDown" to move between months and "Shift+PageUp/PageDown" to move between years. "Home" and "End" move to the first or last day of the week.',
    'Practices.Labels_DatePicker_HelpDescription_Month':
        'Use the arrow keys to move between months. Hold "PageUp/PageDown" to move between years and "Shift+PageUp/PageDown" to move between decades. "Home" and "End" move to the first or last month of the year.',
    'Practices.Labels_DatePicker_HelpDescription_Year':
        'Use the arrow keys to move between years. Hold "PageUp/PageDown" to move between pages. "Home" and "End" move to the first or last year of the current page.',
    'Practices.Labels_Table_FirstPage': 'Go to the first page',
    'Practices.Labels_Table_LastPage': 'Go to the last page',
    'Practices.Labels_Table_NextPage': 'Go to the next page',
    'Practices.Labels_Table_PreviousPage': 'Go to the previous page',
    'Practices.Labels_Table_CurrentPage': 'Current page',
    'Practices.Labels_Table_TotalPage': 'Total pages',
    'Practices.Labels_Table_Of': 'of',
    'Practices.Labels_Table_NoMoreDataAvailable': 'No more data',
    'Practices.Labels_Table_Ascending': 'ascending',
    'Practices.Labels_Table_Descending': 'descending',
    'Practices.Labels_Table_ClickToSort': 'Click to sort {{dir}}',
    'Practices.Labels_Table_NumberOfEntries': '{{count}} entries loaded.',
    'Practices.Labels_Table_Notification_Sort': 'Sorting the table...',
    'Practices.Labels_Table_Notification_Page': 'Loading page {{number}}...',
    'Practices.Labels_Table_Notification_PageSize': 'Changing the page size to {{number}}...',
    'Practices.Labels_Table_Notification_Filter': 'Searching the table...',
    'Practices.Labels_Table_SelectRow': 'Select row',
    'Practices.Labels_Table_SelectAll': 'Select all',
    'Practices.Labels_Table_NoEntries': 'No entries',
    'Practices.Labels_Table_Selection': 'Selection',
    'Practices.Labels_Table_ResizeColumn': 'Resize column {{column}}',
    'Practices.Labels_Table_Columns': 'Columns',
    'Practices.Labels_Search': 'Search',
    'Practices.Labels_Select_SearchText': 'Type to search or select',
    'Practices.Labels_Select_NotFound': 'No entries found',
    'Practices.Labels_Select_Remove': 'Remove:',
    'Practices.Labels_Input_NoInputValue': 'Not specified',
    'Practices.Labels_Input_CheckboxYes': 'Selected',
    'Practices.Labels_Input_CheckboxNo': 'Not selected',
    'Practices.Labels_ExpansionPanel': 'Expandable panel',
    'Practices.Labels_Navigation_ServiceNavigation': 'Service navigation',
    'Practices.Labels_Navigation_MainNavigation': 'Main navigation',
    'Practices.Labels_Navigation_FooterNavigation': 'Footer navigation',
    'Practices.Labels_Navigation_ChooseOtherLanguage': 'Choose another language',
    'Practices.Labels_Navigation_ActiveMenuItem': 'Active menu item',
    'Practices.Labels_Navigation_Close': 'Close navigation',
    'Practices.Labels_Navigation_Back': 'Back',
    'Practices.Labels_Navigation_Breadcrumbs': 'Breadcrumbs',
    'Practices.Labels_Navigation_Home': 'Home',
    'Practices.Labels_Modal_Close': 'Close modal',
    'Practices.Labels_Dialog_Close': 'Close dialog',
    'Practices.Labels_Hint': 'Note',
    'Practices.Labels_Save': 'Save',
    'Practices.Labels_Ok': 'OK',
    'Practices.Labels_Confirm': 'Got it',
    'Practices.Labels_Cancel': 'Cancel',
    'Practices.Labels_Create': 'Create',
    'Practices.Labels_Delete': 'Delete',
    'Practices.Labels_DeletePrompt': 'This cannot be undone. Delete anyway?',
    'Practices.Labels_DiscardChanges': 'Discard changes',
    'Practices.Labels_DiscardChangesPrompt': 'All unsaved changes are lost when you leave the page.',
    'Practices.Labels_Yes': 'Yes',
    'Practices.Labels_No': 'No',
    'Practices.Labels_No_File_Selected': 'No file selected',
    'Practices.Labels_Choose_File': 'Choose file',
    'Practices.Labels_Toast_Close': 'Close notification',
    'Practices.Labels_Status_Action': 'Running...',
    'Practices.Labels_Status_Action_Save': 'Saving...',
    'Practices.Labels_Status_Action_Save_Success': 'Saved.',
    'Practices.Labels_Status_Action_Delete': 'Deleting...',
    'Practices.Labels_Status_Action_Delete_Success': 'Deleted.',
    'Practices.Labels_Status_Query': 'Loading data...',
    'Practices.Labels_Status_Query_List': 'Loading entries...',
    'Practices.Labels_FormField_Clear_Title': 'Clear selection',
    'Practices.Labels_FormField_Clear_AriaLabel': 'Clear selection',
    'Practices.Labels_FormularInvalid': 'The form is incomplete or contains invalid input.',
} as const;

export type PuiBuiltInLabelKey = keyof typeof PUI_DEFAULT_LABELS;

/** Built-in label key with autocomplete, while also accepting any custom application key. */
export type PuiLabelKey = PuiBuiltInLabelKey | (string & {});

/** Partial map of label overrides. */
export type PuiLabelsMap = Partial<Record<PuiBuiltInLabelKey, string>> & Record<string, string | undefined>;

/** Optional interpolation values replacing `{{name}}` placeholders in a label template. */
export type PuiLabelParams = Record<string, unknown>;

/** Resolves a label key (with optional interpolation params) to a display string. */
export type PuiLabelResolver = (key: PuiLabelKey, params?: PuiLabelParams) => string;

/** Replaces `{{key}}` placeholders in `template` using values from `params`. */
export function interpolateLabel(template: string, params?: PuiLabelParams): string {
    if (!params) {
        return template;
    }
    return template.replace(/\{\{\s*([^}\s]+)\s*\}\}/g, (match, key: string) => {
        const value = params[key];
        return value === undefined || value === null ? match : String(value);
    });
}

/** Creates a label resolver backed by a static map, falling back to `PUI_DEFAULT_LABELS` and then the raw key. */
export function createMapLabelResolver(overrides?: PuiLabelsMap): PuiLabelResolver {
    return (key: PuiLabelKey, params?: PuiLabelParams) => {
        const raw = overrides?.[key] ?? (PUI_DEFAULT_LABELS as Record<string, string>)[key] ?? key;
        return interpolateLabel(raw, params);
    };
}

/**
 * Signal token providing the active `PuiLabelResolver`.
 *
 * Defaults to `PUI_DEFAULT_LABELS` (English). Override at the application or subtree level with
 * `provideLabels()` or `provideTranslateLabels()` (from `@nexplore/practices-ui-tailwind/translate`).
 */
export const PUI_LABELS = new InjectionToken<Signal<PuiLabelResolver>>('PUI_LABELS', {
    providedIn: 'root',
    factory: () => signal(createMapLabelResolver()),
});

/**
 * Signal token providing the active BCP-47 locale tag (e.g. `'en-US'`, `'de-CH'`, `'fr-CH'`).
 *
 * Used by `DateService` and formatting helpers. Defaults to Angular's `LOCALE_ID`.
 */
export const PUI_LOCALE = new InjectionToken<Signal<string>>('PUI_LOCALE', {
    providedIn: 'root',
    factory: () => signal(inject(LOCALE_ID, { optional: true }) ?? 'en-US'),
});

/**
 * Provides custom labels at the current injector (app root, route, or component subtree).
 *
 * Accepts a static partial map, a reactive `Signal<PuiLabelsMap>`, or a reactive `Signal<PuiLabelResolver>`.
 * Unspecified keys automatically fall back to any parent `PUI_LABELS` provider and then `PUI_DEFAULT_LABELS`.
 */
export function provideLabels(labels: PuiLabelsMap | Signal<PuiLabelsMap> | Signal<PuiLabelResolver>): Provider[] {
    return [
        {
            provide: PUI_LABELS,
            useFactory: () => {
                const parent = inject(PUI_LABELS, { skipSelf: true, optional: true });
                if (isSignal(labels)) {
                    return computed<PuiLabelResolver>(() => {
                        const value = labels();
                        const fallback = parent?.() ?? createMapLabelResolver();
                        if (typeof value === 'function') {
                            return (key, params) => {
                                const resolved = value(key, params);
                                return resolved && resolved !== key ? resolved : fallback(key, params);
                            };
                        }
                        return (key, params) => {
                            const override = value[key];
                            return override !== undefined ? interpolateLabel(override, params) : fallback(key, params);
                        };
                    });
                }
                return computed<PuiLabelResolver>(() => {
                    const fallback = parent?.() ?? createMapLabelResolver();
                    return (key, params) => {
                        const override = labels[key];
                        return override !== undefined ? interpolateLabel(override, params) : fallback(key, params);
                    };
                });
            },
        },
    ];
}

/** Provides a static or reactive locale signal for `DateService` and locale-aware components. */
export function provideLocale(locale: string | Signal<string>): Provider[] {
    return [
        {
            provide: PUI_LOCALE,
            useValue: isSignal(locale) ? locale : signal(locale),
        },
    ];
}

/**
 * Injects a reactive label lookup function backed by `PUI_LABELS`.
 *
 * Calling the returned function inside a `computed()`, `effect()`, or template tracks signal updates automatically.
 */
export function injectLabel(): PuiLabelResolver {
    const labels = inject(PUI_LABELS);
    return (key: PuiLabelKey, params?: PuiLabelParams) => labels()(key, params);
}

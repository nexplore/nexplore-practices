import { FeatureName } from './features';

type Guidance = {
    [Name in FeatureName]: {
        use: string;
        caution: string;
        avoid: string;
        related: [Exclude<FeatureName, Name>, Exclude<FeatureName, Name>, ...Exclude<FeatureName, Name>[]];
    };
};

export const guidance: Guidance = {
    Typography: {
        use: 'Start with headings and paragraphs when the reading order already tells the story.',
        avoid: 'When values need aligned columns for comparison.',
        caution: 'Make the heading level reflect structure, not the font size you want.',
        related: ['Separator', 'Panel'],
    },
    'Expansion panels': {
        use: 'Let readers scan headings and reveal only the details they need.',
        avoid: 'When hidden details include errors or required steps.',
        caution:
            'Keep required inputs, errors and the main answer visible. Allow several panels to stay open for comparison.',
        related: ['Tabs', 'Panel', 'Two columns'],
    },
    Tabs: {
        use: 'Switch between a few peer views of the same subject, one visible at a time.',
        avoid: 'When readers must see both panels at once.',
        caution: 'Do not use tabs for ordered steps or information that must be compared side by side.',
        related: ['Expansion panels', 'Wizard', 'Two columns', 'Segmented control'],
    },
    Card: {
        use: 'Group the title, details and actions of one repeatable object.',
        avoid: 'When people scan one attribute across many records.',
        caution: 'When people scan the same attribute across many objects, rows line up better than cards.',
        related: ['Teaser', 'Grid table', 'Panel'],
    },
    Separator: {
        use: 'Mark a boundary between groups when spacing alone is unclear.',
        avoid: 'When a heading would explain the grouping better.',
        caution: 'A line cannot name a section. Avoid adding a line between every pair of controls.',
        related: ['Typography', 'Panel'],
    },
    Badge: {
        use: 'Show a short status or count next to the object it describes.',
        avoid: 'When the label is really a filter or action.',
        caution: 'Use text, not color alone. A badge that changes a filter should be a button.',
        related: ['Toggle group', 'Icons', 'Status hub'],
    },
    Panel: {
        use: 'Keep supporting content visible when it affects the next decision.',
        avoid: 'When every section would get the same emphasis.',
        caution: 'If every section is highlighted, none stands out. Keep ordinary copy unframed.',
        related: ['Expansion panels', 'Card', 'Typography'],
    },
    Icons: {
        use: 'Reinforce familiar actions or distinguish recurring categories in tight spaces.',
        avoid: 'When an unfamiliar symbol would replace a clear label.',
        caution:
            'Give icon-only actions an accessible name. Keep visible labels for unfamiliar or consequential actions.',
        related: ['Buttons', 'Badge', 'Tooltip'],
    },
    'Two columns': {
        use: 'Keep a choice and its result in view together, like a canton and its cities.',
        avoid: 'When stacking would break the reading order.',
        caution: 'Check which column comes first when stacked. Do not rely on left and right in the instructions.',
        related: ['Master and detail', 'Pane group', 'Two column navigation'],
    },
    'Step box': {
        use: 'Number instructions that readers can follow at their own pace.',
        avoid: 'When the steps must be enforced or saved.',
        caution: 'A step number alone does not enforce order or preserve progress.',
        related: ['Wizard', 'Timeline'],
    },
    Teaser: {
        use: 'Offer a short preview with one clear destination.',
        avoid: 'When a single link already explains the destination.',
        caution: 'Use an ordinary link if the title already explains the destination.',
        related: ['Arrow link', 'Card'],
    },
    Buttons: {
        use: 'Run an explicit action such as saving a form.',
        avoid: 'When following a link is the entire task.',
        caution: 'Name the result. Use links for destinations, not buttons that imitate links.',
        related: ['Arrow link', 'Split button', 'Toggle group'],
    },
    'Button spinner': {
        use: 'Show that a single action is still running at its point of origin.',
        avoid: 'When the task continues after leaving the page.',
        caution: 'Prevent duplicate requests. For work that continues after navigation, keep status elsewhere too.',
        related: ['Status hub', 'Toasts', 'Buttons'],
    },
    'Dropdown button': {
        use: 'Offer several related commands of similar importance when space is limited.',
        avoid: 'When one action is used far more than the others.',
        caution: 'Do not use a command menu to collect a persistent field value.',
        related: ['Split button', 'Toolbar', 'Select'],
    },
    'Arrow link': {
        use: 'Take readers to a named destination or deeper example.',
        avoid: 'When the action changes data instead of navigating.',
        caution: 'Use destination text that makes sense outside the surrounding paragraph.',
        related: ['Teaser', 'Buttons', 'Breadcrumbs'],
    },
    Tooltip: {
        use: 'Provide optional clarification for a term or compact control.',
        avoid: 'When the instructions are essential to complete the task.',
        caution: 'Required instructions must remain visible. Make help available without hover.',
        related: ['Form field', 'Expansion panels'],
    },
    'Text input': {
        use: 'Collect short free text, identifiers or codes that can contain leading zeros.',
        avoid: 'When only known values are valid.',
        caution: 'Do not force people to remember a value when the valid choices are known.',
        related: ['Text area', 'Number input', 'Combobox'],
    },
    'Text area': {
        use: 'Let people compose or paste several lines and review them before saving.',
        avoid: 'When separate facts need separate validation.',
        caution: 'Allow room to reread the answer. Separate distinct facts into their own fields.',
        related: ['Text input', 'Inline edit', 'Feedback'],
    },
    'Number input': {
        use: 'Collect a quantity where arithmetic or stepping makes sense.',
        avoid: 'When leading zeros matter, as in a postal code.',
        caution: 'Show the unit and valid range. Phone numbers, postal codes and IDs are text.',
        related: ['Text input', 'Year input', 'Form validation'],
    },
    'In-page search': {
        use: 'Narrow content already on screen without committing a selection.',
        avoid: 'When users need to commit a selected value.',
        caution: 'Keep the filter visible and provide a way to recover from zero results.',
        related: ['Combobox', 'Inline selectable list', 'Command palette'],
    },
    Select: {
        use: 'Save space for one familiar value from a manageable list, especially on phones.',
        avoid: 'When people need to see or compare all options.',
        caution: 'Opening the list hides context. Keep important, unfamiliar or easily compared choices visible.',
        related: ['Radio button group', 'Combobox', 'Segmented control'],
    },
    Combobox: {
        use: 'Find one known item by typing part of its name in a long catalog.',
        avoid: 'When users do not know what to type.',
        caution:
            'Support browsing and no-result recovery. If users cannot predict the name, search alone is not enough.',
        related: ['Select', 'Radio button group', 'Select option', 'Multiselect combobox', 'Native table'],
    },
    'Multiselect combobox': {
        use: 'Find a few known names in a large catalog when the selected chips remain easy to review.',
        avoid: 'When most items are chosen or users need to browse.',
        caution:
            'A long source list is not enough reason to use chips. Repeated searches, wrapped chips and hidden choices slow down bulk work.',
        related: [
            'Checkbox group',
            'Toggle group',
            'Inline selectable list',
            'Bulk selection',
            'Native table',
            'Combobox',
        ],
    },
    'Select option': {
        use: 'Disambiguate similar search results with one short extra detail such as a region.',
        avoid: 'When several attributes need to line up across results.',
        caution: 'Keep options noninteractive. If users compare multiple attributes, use columns instead.',
        related: ['Combobox', 'Inline selectable list', 'Native table'],
    },
    Calendar: {
        use: 'Keep neighboring dates visible while comparing weekdays or availability.',
        avoid: 'When typing a familiar date would be faster.',
        caution: 'Avoid making people page through years to enter a known date.',
        related: ['Date input', 'Month input', 'Year input'],
    },
    'Date input': {
        use: 'Collect a precise day without permanently occupying space for a calendar.',
        avoid: 'When the answer is only a month or year.',
        caution: 'Support direct entry for known dates. Do not invent a day if only a month is needed.',
        related: ['Calendar', 'Month input', 'Year input'],
    },
    'Month input': {
        use: 'Choose a billing or reporting month within a year.',
        avoid: 'When a specific day affects the outcome.',
        caution: 'Store month precision explicitly instead of implying the user chose the first day.',
        related: ['Year input', 'Date input'],
    },
    'Year input': {
        use: 'Choose an annual period or record a year without a month or day.',
        avoid: 'When the period spans two calendar years.',
        caution: 'For periods like academic years spanning two dates, present explicit labels.',
        related: ['Month input', 'Select', 'Number input'],
    },
    'Segmented control': {
        use: 'Switch immediately between a few short, mutually exclusive modes such as day, week and month.',
        avoid: 'When labels wrap or each option opens a different panel.',
        caution: 'If labels wrap or need descriptions, prefer radios. Use tabs when the choices name separate panels.',
        related: ['Radio button group', 'Toggle group', 'Tabs'],
    },
    'Toggle group': {
        use: 'Combine a few independent, reversible filters that take effect immediately.',
        avoid: 'When choices are mutually exclusive or need explanations.',
        caution:
            'Use stable labels and an obvious pressed state. For a submitted answer or long labels, use checkboxes.',
        related: ['Checkbox group', 'Segmented control', 'Inline selectable list'],
    },
    'Inline selectable list': {
        use: 'Let people browse rows and compare descriptions while making several choices.',
        avoid: 'When selecting most rows would take dozens of taps.',
        caution:
            'Keep selected rows visible or easy to review. Add filtering and bulk actions when repeated clicks dominate.',
        related: ['Checkbox group', 'Bulk selection', 'Multiselect combobox', 'Grid table'],
    },
    'Agent chat': {
        use: 'Find a component by name, compare alternatives and open a live example. Review bookmarks before adding them to Saved.',
        avoid: 'Keep direct controls for tasks that already take a single click.',
        caution: 'Treat replies as untrusted. Check every proposed action and every draft from a view.',
        related: ['Agent actions', 'MCP app', 'Bulk review'],
    },
    'Agent actions': {
        use: 'Make a task available from the toolbar, command palette and an optional browser assistant.',
        avoid: 'Do not offer tools that cannot validate their arguments or show an exact proposal.',
        caution: 'Check the affected rows before approving. A failed row can be retried independently.',
        related: ['Bulk review', 'Keyboard shortcuts', 'Command palette', 'MCP app'],
    },
    'MCP app': {
        use: 'Show a focused view of a tool result inside a host.',
        avoid: 'Keep account sign-in and tokens outside the view.',
        caution:
            'The guide preview uses the same views with an in-page bridge. Use the local host to test the sandbox and generated API reference.',
        related: ['Agent actions', 'Agent chat', 'Bulk review'],
    },
    'Bulk review': {
        use: 'Check proposed edits, additions and removals together before committing them.',
        avoid: 'For a single change that can be reviewed directly in its form.',
        caution:
            'Only allow independent changes to be excluded. Keep removals explicit and separate editing a draft from applying it.',
        related: ['Bulk selection', 'Inline edit', 'Signal Forms'],
    },
    'Bulk selection': {
        use: 'Choose most matches at once, then remove exceptions or review the final set.',
        avoid: 'When the scope of “all” is unclear.',
        caution:
            'State whether all means visible results, this page or every matching record. Preserve choices outside the filter and confirm destructive actions.',
        related: ['Inline selectable list', 'Range selection', 'Native table', 'Virtual list'],
    },
    'Radio buttons': {
        use: 'Show mutually exclusive answers with space to explain each choice.',
        avoid: 'When several answers can apply together.',
        caution: 'Avoid a default when it could imply consent. Include a none option if clearing must be possible.',
        related: ['Radio button group', 'Checkboxes', 'Segmented control'],
    },
    'Radio button group': {
        use: 'Ask one question with a short set of visible, mutually exclusive answers.',
        avoid: 'When the choices fill several screens.',
        caution: 'Use a shared legend. If the list takes over the page, consider a compact or searchable alternative.',
        related: ['Select', 'Combobox', 'Checkbox group', 'Segmented control'],
    },
    Checkboxes: {
        use: 'Record an independent yes or no decision or explicit acknowledgement.',
        avoid: 'When an explicit yes or no answer is required.',
        caution: 'Unchecked is not the same as a deliberate no. For a required yes or no answer, show both options.',
        related: ['Radio buttons', 'Checkbox group', 'Toggle group'],
    },
    'Checkbox group': {
        use: 'Select any number of visible answers to one question when the full set fits comfortably.',
        avoid: 'When only one answer is allowed.',
        caution: 'State selection limits up front. Avoid hiding a short set of options in a searchable popup.',
        related: ['Radio button group', 'Inline selectable list', 'Toggle group', 'Multiselect combobox'],
    },
    'File input': {
        use: 'Choose a local file through the device picker.',
        avoid: 'When the user should choose a file already on the server.',
        caution:
            'Tell people accepted formats and limits before selection. Choosing a file is not the same as uploading it.',
        related: ['Form validation', 'Button spinner', 'Status hub'],
    },
    'Form field': {
        use: 'Keep a label, control, hint and error message together.',
        avoid: 'When several choices need one shared legend.',
        caution: 'Use a persistent label rather than a placeholder. Use one shared legend for a group.',
        related: ['Form validation', 'Read-only label and value', 'Checkbox group'],
    },
    'Read-only label and value': {
        use: 'Present recorded information when editing is not available in this view.',
        avoid: 'When users expect to edit the value in place.',
        caution: 'Do not make plain information look like a broken or disabled form.',
        related: ['Inline edit', 'Form field'],
    },
    'Choosing a control': {
        use: 'Start with the decision users make, not the amount of space available.',
        avoid: 'When the problem is navigation, not selection.',
        caution: 'Check real option labels and common selection counts at phone width before settling on a pattern.',
        related: ['Radio button group', 'Inline selectable list', 'Multiselect combobox'],
    },
    'Signal Forms': {
        use: 'Keep field values, disabled state and validation tied to a shared model.',
        avoid: 'When only temporary display state changes.',
        caution: 'Use local state for transient presentation such as which panel is open.',
        related: ['Form field', 'Form validation', 'Inline edit'],
    },
    'Form validation': {
        use: 'Explain what must change when an answer cannot be accepted.',
        avoid: 'When a hint would suffice and the input is valid.',
        caution: 'Avoid showing errors before interaction. Preserve entered values and explain how to correct them.',
        related: ['Form field', 'Signal Forms', 'Status hub'],
    },
    'Grid table': {
        use: 'Choose Grid table when one record needs several lines, cells that span tracks or a different layout in a narrow pane.',
        avoid: 'Use Native table for comparing values down straight columns, such as prices or dates.',
        caution: 'Keep the reading order meaningful at every width. A visual move does not change the keyboard order.',
        related: ['Native table', 'Card', 'Inline selectable list'],
    },
    'Native table': {
        use: 'Compare multiple attributes across rows, sort columns or select records using their details.',
        avoid: 'When each record needs a different layout.',
        caution:
            'Keep essential columns visible. Use pagination for repeatable positions and define the scope of selection.',
        related: ['Grid table', 'Bulk selection', 'Infinite scrolling', 'Master and detail'],
    },
    'Infinite scrolling': {
        use: 'Continue exploratory browsing without asking for a page change.',
        avoid: 'When users return to a specific page or need totals.',
        caution:
            'Restore the return position. Avoid endless loading when people need totals, a stable location or a reachable footer.',
        related: ['Virtual list', 'Native table'],
    },
    Timeline: {
        use: 'Show when events occurred and how they relate in sequence.',
        avoid: 'When the sequence represents steps still to complete.',
        caution: 'Do not imply required next steps. Keep dates or event labels visible when details collapse.',
        related: ['Step box', 'Expansion panels', 'Wizard'],
    },
    Feedback: {
        use: 'Collect a report with context about the affected area.',
        avoid: 'When a short field error can resolve the issue directly.',
        caution:
            'Let people review sensitive context before sending it. Do not require screenshots for simple comments.',
        related: ['Text area', 'Popups', 'Status hub'],
    },
    Toasts: {
        use: 'Acknowledge a completed, low-risk action without moving focus.',
        avoid: 'When missing the message could cause harm.',
        caution: 'Do not put the only copy of a critical error or required action in a timed message.',
        related: ['Notification center', 'Status hub', 'Form validation'],
    },
    Popups: {
        use: 'Ask for a short decision that must be resolved before continuing.',
        avoid: 'When the task needs several pages or frequent reference.',
        caution: 'Avoid stacking dialogs. Put long tasks on a page and return focus when closing.',
        related: ['Sheet', 'Side panel', 'Wizard'],
    },
    'Status hub': {
        use: 'Track pending work and outcomes across several actions.',
        avoid: 'When the feedback belongs beside one field.',
        caution: 'Keep field errors beside their fields and local progress on the initiating control.',
        related: ['Button spinner', 'Notification center', 'Toasts'],
    },
    'Portal shell · Changes layout': {
        use: 'Give several services a shared header, language switcher and footer while each service has its own pages.',
        avoid: 'For a single workspace where people switch often between tools. A sidebar keeps those tools in view.',
        caution:
            'Keep the service menu consistent across pages. Put actions like “Save application” next to the form, not in the site header.',
        related: ['Sidebar shell', 'Top navigation', 'Mobile shell'],
    },
    Breadcrumbs: {
        use: 'Show the current location in a hierarchy and link to parent pages.',
        avoid: 'When showing history rather than hierarchy.',
        caution: 'Represent structure, not browser history. Use a return link for a filtered result set.',
        related: ['Navigation tree', 'Arrow link', 'Table of contents'],
    },
    'Lazy loading': {
        use: 'Defer code for a feature that is not needed on the first screen.',
        avoid: 'When the content is needed for the first interaction.',
        caution: 'Keep navigation discoverable and provide feedback when loading takes time.',
        related: ['Status hub', 'Navigation list'],
    },
    'Side panel': {
        use: 'Inspect or edit one record while preserving the underlying list context.',
        avoid: 'When the main content becomes too narrow to use.',
        caution: 'On a narrow screen, avoid compressing both areas until neither is readable.',
        related: ['Master and detail', 'Sheet', 'Popups'],
    },
    'Sidebar shell': {
        use: 'Keep frequent destinations visible beside a large work area.',
        avoid: 'When only a couple of destinations exist.',
        caution: 'Offer a drawer on small screens and avoid consuming space with rarely used links.',
        related: ['Top navigation', 'Documentation shell', 'Navigation tree'],
    },
    'Top navigation': {
        use: 'Expose a few high-level destinations across the page header.',
        avoid: 'When long labels or deep groups crowd the header.',
        caution: 'Test long translated labels. Move to a drawer before they crowd the page.',
        related: ['Sidebar shell', 'Bottom navigation', 'Menu bar'],
    },
    'Navigation tree': {
        use: 'Explore nested collections when users need to expand several branches.',
        avoid: 'When a flat list would expose every destination.',
        caution: 'Use a plain link list for shallow structures. Keep the active path visible.',
        related: ['Navigation list', 'Breadcrumbs', 'Sidebar shell'],
    },
    'Menu bar': {
        use: 'Group nested commands under familiar top-level labels in dense applications.',
        avoid: 'When these are ordinary links rather than commands.',
        caution: 'For ordinary page links use simpler navigation that does not require menu keyboard behavior.',
        related: ['Top navigation', 'Toolbar', 'Command palette'],
    },
    'Documentation shell': {
        use: 'Combine navigation between documents with links to headings inside the current document.',
        avoid: 'When a short article fits comfortably on one screen.',
        caution: 'For one short page the extra navigation can outweigh the content.',
        related: ['Table of contents', 'Sidebar shell', 'Two column navigation'],
    },
    Wizard: {
        use: 'Guide a dependent sequence where each answer affects what comes next.',
        avoid: 'When all questions fit in a short form.',
        caution:
            'Preserve previous answers and provide review before completion. Avoid splitting a short form unnecessarily.',
        related: ['Step box', 'Signal Forms', 'Tabs'],
    },
    'Adaptive sheet': {
        use: 'Keep a short task within reach on phones and beside the page on larger screens.',
        avoid: 'When the panel must stay anchored to a specific edge.',
        caution:
            'The opening gesture selects the layout on tablets. Typing inside never switches it. Resizing keeps your work.',
        related: ['Sheet', 'Snap points', 'Master and detail'],
    },
    Sheet: {
        use: 'Open a temporary edge panel for a short task without losing the current page.',
        avoid: 'When the destination needs a shareable address.',
        caution: 'Use an adaptive sheet if placement should follow the device rather than the page structure.',
        related: ['Adaptive sheet', 'Side panel', 'Snap points', 'Popups'],
    },
    Regions: {
        use: 'Adapt individual areas to the width of their container inside an existing layout.',
        avoid: 'When collapsing the region would hide the only way forward.',
        caution: 'Keep hidden functions reachable and move focus out before collapsing an area.',
        related: ['Sidebar shell', 'Two columns', 'Pane group'],
    },
    'Skip link': {
        use: 'Let keyboard users bypass repeated navigation on each page.',
        avoid: 'When the target is missing or cannot receive focus.',
        caution: 'Place it early in the focus order and move focus to the target, not just the viewport.',
        related: ['Navigation list', 'Table of contents'],
    },
    'Navigation list': {
        use: 'Offer ordinary destinations under a small number of expandable headings.',
        avoid: 'When users need to explore a deep hierarchy.',
        caution: 'Do not make readers expand several levels to reach common destinations.',
        related: ['Navigation tree', 'Top navigation'],
    },
    'Two column navigation': {
        use: 'Keep links beside a long article without adding a full documentation shell.',
        avoid: 'When headings alone make the page easy to scan.',
        caution: 'Check the stacked order on phones. Short articles usually need only headings.',
        related: ['Table of contents', 'Two columns', 'Documentation shell'],
    },
    'Table of contents': {
        use: 'Jump among headings inside one long document.',
        avoid: 'When sections do not have stable destinations.',
        caution: 'Mirror the heading hierarchy and give each target a stable identifier.',
        related: ['Breadcrumbs', 'Documentation shell', 'Skip link'],
    },
    Workspace: {
        use: 'Keep several documents open while users rearrange tabs or compare panes.',
        avoid: 'When there is one linear task and no parallel documents.',
        caution:
            'Avoid a desktop workspace for a single linear task. Preserve active documents when the layout collapses.',
        related: ['Tabs', 'Pane group', 'Master and detail'],
    },
    'Pane group': {
        use: 'Let users resize adjacent areas when their relative importance changes.',
        avoid: 'When either pane would be unusably narrow.',
        caution: 'Provide keyboard resizing and minimum usable widths. Stack on small screens.',
        related: ['Two columns', 'Workspace', 'Master and detail'],
    },
    'Command palette': {
        use: 'Find a known action by name across a large application.',
        avoid: 'When a command would have no visible alternative.',
        caution: 'Keep visible paths for new users and offer a trigger that does not require a keyboard.',
        related: ['Keyboard shortcuts', 'Menu bar', 'Toolbar'],
    },
    'Keyboard shortcuts': {
        use: 'Speed up frequent actions for experienced keyboard users.',
        avoid: 'When shortcuts override typing or browser commands.',
        caution: 'Do not override text entry or browser shortcuts. Keep the equivalent visible action available.',
        related: ['Command palette', 'Toolbar'],
    },
    'Context menu': {
        use: 'Expose actions specific to the current object at the pointer or keyboard focus.',
        avoid: 'When touch users have no other way to reach the actions.',
        caution: 'Provide a visible action menu for touch users. Never make right-click the only path.',
        related: ['Dropdown button', 'Swipe actions', 'Toolbar'],
    },
    'Split button': {
        use: 'Keep a common default action immediately available alongside less frequent variants.',
        avoid: 'When there is no safe, obvious default action.',
        caution: 'If all commands are equally likely, do not invent a risky default.',
        related: ['Dropdown button', 'Buttons', 'Toolbar'],
    },
    Toolbar: {
        use: 'Keep frequent commands together above the content they affect.',
        avoid: 'When the commands are unrelated or rarely used.',
        caution: 'Retain important actions as width shrinks and give overflow items clear labels.',
        related: ['Action bar', 'Command palette', 'Split button'],
    },
    'Range selection': {
        use: 'Select a contiguous run of items in a predictable order with Shift.',
        avoid: 'When row order changes during selection.',
        caution: 'Keep a non-keyboard alternative. Reconsider the range anchor when sorting or filtering changes.',
        related: ['Bulk selection', 'Inline selectable list', 'Native table'],
    },
    'Inline edit': {
        use: 'Change a small independent value in its reading context.',
        avoid: 'When values must be validated together.',
        caution: 'Make save and cancel clear. Use a form when several values must be validated together.',
        related: ['Text input', 'Signal Forms', 'Read-only label and value'],
    },
    'Notification center': {
        use: 'Keep a reviewable history of messages that can arrive while users are busy.',
        avoid: 'When an immediate decision is mandatory.',
        caution: 'Separate unread messages from actions still in progress.',
        related: ['Toasts', 'Status hub'],
    },
    'Mobile shell': {
        use: 'When people often switch between sections like Inbox, Files and Calendar on a phone.',
        avoid: 'For a single task like checkout. Show the next step instead of a row of unrelated destinations.',
        caution:
            'Keep the same sections in the same order as people move between screens. Put actions like “Send” next to the message.',
        related: ['Bottom navigation', 'Top navigation', 'Action bar'],
    },
    'Bottom navigation': {
        use: 'Switch among a few frequently used destinations on a phone.',
        avoid: 'When the items are actions rather than destinations.',
        caution: 'Use persistent text labels. Put actions like Save in an action bar, not among destinations.',
        related: ['Action bar', 'Top navigation', 'Mobile shell'],
    },
    'Snap points': {
        use: 'Let people alternate between a preview and more detail while retaining background context.',
        avoid: 'When one panel height is enough.',
        caution: 'Provide buttons as well as dragging. Use a simple sheet if there is only one useful height.',
        related: ['Sheet', 'Master and detail'],
    },
    'Master and detail': {
        use: 'Move through records while keeping the selected record and list position.',
        avoid: 'When the detail is a separate, unrelated workflow.',
        caution: 'On phones use a clear return path rather than squeezing two panes together.',
        related: ['Side panel', 'Pane group', 'Grid table'],
    },
    'Action bar': {
        use: 'Keep the main action within reach while editing long content.',
        avoid: 'When actions are already visible alongside their fields.',
        caution: 'Leave room for the last field and the keyboard. Do not duplicate the navigation dock.',
        related: ['Toolbar', 'Buttons', 'Bottom navigation'],
    },
    'Pull to refresh': {
        use: 'Refresh a time-sensitive list from the top on touch devices.',
        avoid: 'When a drag gesture could discard unsaved work.',
        caution: 'Keep an explicit refresh button and preserve existing data if refreshing fails.',
        related: ['Button spinner', 'Infinite scrolling', 'Status hub'],
    },
    'Swipe actions': {
        use: 'Speed up frequent, reversible actions on individual rows.',
        avoid: 'When a hidden gesture is the only way to act.',
        caution: 'Offer the same commands in a visible menu. Avoid irreversible full-swipe actions.',
        related: ['Context menu', 'Dropdown button', 'Action bar'],
    },
    'Virtual list': {
        use: 'Limit rendered rows when a large collection makes scrolling slow.',
        avoid: 'When the list is short or needs browser-wide text search.',
        caution:
            'Virtualization reduces rendering work, not search effort. Provide filtering and test keyboard focus across recycled rows.',
        related: ['Infinite scrolling', 'Bulk selection', 'In-page search'],
    },
    'Resource keys': {
        use: 'Check translation fallback when a label is missing in the active language.',
        avoid: 'When displaying untranslated text to end users.',
        caution: 'Do not ship raw keys as instructions. Verify longer translations at narrow widths.',
        related: ['Typography', 'Form field'],
    },
};

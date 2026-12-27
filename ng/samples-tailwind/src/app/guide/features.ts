import { Readiness, readinessByFeature, readinessLabels, searchAliases } from './component-index';

export interface Feature {
    name: string;
    group: string;
    description: string;
    readiness?: Readiness;
    replacement?: string;
    route: string;
    family?: string;
    parts?: readonly string[];
    demo?: 'controls' | 'layout' | 'navigation' | 'desktop' | 'mobile';
}

const parts: Record<string, readonly string[]> = {
    Card: ['Card header', 'Card title', 'Card content'],
    Icons: ['Icon enumeration'],
    Buttons: ['Button arrows'],
    'Form field': ['Label', 'Notice'],
    'Date input': ['Calendar picker', 'Calendar flyout'],
    Calendar: ['Calendar toolbar', 'Calendar item', 'Date view', 'Month view', 'Year view', 'Week labels'],
    'Grid table': ['Row layout', 'Grid column', 'Grid cell'],
    'Native table': [
        'Column group',
        'Header row',
        'Header cell',
        'Footer cell',
        'Column resize handle',
        'Selection column',
        'Table toolbar',
        'Column visibility menu',
        'Pagination',
        'Page size',
        'Table status',
        'Loading',
        'Empty state',
    ],
    Timeline: ['Timeline item'],
    Feedback: ['Feedback picker', 'Screenshot', 'Feedback context'],
    Popups: ['Modal', 'Modal title', 'Modal subtitle', 'Action dialog', 'Flyout', 'Flyout title'],
    Toasts: ['Toast action', 'Toaster'],
    'Portal shell · Changes layout': [
        'Header',
        'Header logo',
        'Side navigation',
        'Side navigation item',
        'Side navigation pane',
        'Sidenav footer',
        'Footer',
    ],
    Breadcrumbs: ['Breadcrumb item'],
    'Side panel': ['Side overlay panel'],
    'Navigation list': ['Nav group', 'Nav item'],
    'Navigation tree': ['Nav label', 'Nav link'],
    'Two column navigation': ['Nav expansion panel'],
    'Pane group': ['Pane', 'Pane handle'],
    'Keyboard shortcuts': ['Shortcut help dialog'],
    Toolbar: ['Toolbar group', 'Toolbar action'],
    'Master and detail': ['Split shell'],
    'Pull to refresh': ['Refresh indicator'],
    'Swipe actions': ['Swipe action'],
    'Bulk review': ['Draft', 'Diff', 'Change set', 'Bulk edit'],
};

export function matchesFeature(item: Feature, term: string): boolean {
    const query = term.trim().toLowerCase();
    if (Object.hasOwn(readinessLabels, query)) return item.readiness === query;
    return [
        item.name,
        item.family,
        item.group,
        item.description,
        ...(item.parts ?? []),
        ...(searchAliases.get(item.name) ?? []),
    ]
        .join(' ')
        .toLowerCase()
        .includes(query);
}

function section<const Name extends string>(
    group: string,
    rows: [Name, string, string?][],
    demo?: Feature['demo'],
    family?: string
): (Feature & { name: Name })[] {
    return rows.map(([name, description, route]) => ({
        name,
        group,
        description,
        ...readinessByFeature.get(name),
        family,
        parts: parts[name],
        route: route ?? '/' + name.toLowerCase().replaceAll(' ', '-'),
        demo: route ? undefined : demo,
    }));
}

export const catalog = [
    ...section(
        'Layout & typography',
        [
            ['Typography', 'Compare headings, paragraphs and lists.', '/typography'],
            ['Expansion panels', 'Reveal supporting information on demand.', '/expansion-panels'],
            ['Tabs', 'Switch views horizontally or vertically.', '/tabs'],
            ['Card', 'Group related content and actions.'],
            ['Separator', 'Separate adjacent groups of content.'],
            ['Badge', 'Label a category, count or status.'],
            ['Panel', 'Highlight a section without a toggle.'],
            ['Icons', 'Browse the icon set.'],
            ['Two columns', 'Keep related content side by side until the columns no longer fit.'],
            ['Step box', 'Label a step in a process.'],
            ['Teaser', 'Preview related content.'],
        ],
        'layout'
    ),
    ...section(
        'Actions',
        [
            ['Buttons', 'Distinguish primary and secondary actions.', '/buttons'],
            ['Button spinner', 'Show a busy button.'],
            ['Dropdown button', 'Choose an action from a menu.'],
            ['Arrow link', 'Link to another example.'],
            ['Tooltip', 'Reveal additional information.'],
        ],
        'layout'
    ),
    ...section(
        'Form controls',
        [
            ['Text input', 'Edit a single line.'],
            ['Text area', 'Edit several lines.'],
            ['Number input', 'Enter a quantity.'],
            ['In-page search', 'Filter a list as you type.'],
        ],
        'controls',
        'Text and numbers'
    ),
    ...section(
        'Form controls',
        [
            ['Select', 'Choose from a native list.'],
            ['Combobox', 'Search and select one item.'],
            ['Multiselect combobox', 'Select several items and remove individual chips.'],
            ['Select option', 'Show extra information in a combobox.'],
        ],
        'controls',
        'Lists and search'
    ),
    ...section(
        'Form controls',
        [
            ['Calendar', 'Select a date in an inline calendar.'],
            ['Date input', 'Open the calendar picker for a day.'],
            ['Month input', 'Pick a month.'],
            ['Year input', 'Pick a year.'],
        ],
        'controls',
        'Dates'
    ),
    ...section(
        'Form controls',
        [
            ['Segmented control', 'Switch between mutually exclusive modes.'],
            ['Toggle group', 'Turn several independent filters on or off.'],
            ['Inline selectable list', 'Scan descriptions and select rows without a popup.'],
            ['Bulk selection', 'Filter, select matching items and review the selection.'],
            ['Radio buttons', 'Choose one option from a group.', '/radio-buttons'],
            ['Radio button group', 'Group mutually exclusive choices.'],
            ['Checkboxes', 'Select one or more options.', '/checkboxes'],
            ['Checkbox group', 'Group independent choices.'],
        ],
        'controls',
        'Choices'
    ),
    ...section(
        'Form controls',
        [
            ['File input', 'Choose a local file without uploading it.'],
            ['Form field', 'Connect a label, input and notice.'],
            ['Read-only label and value', 'Present a value without an editor.'],
        ],
        'controls',
        'Files and field layout'
    ),
    ...section(
        'Form concepts',
        [['Choosing a control', 'Compare selection patterns by list size, typical selection and task.']],
        'controls'
    ),
    ...section('Form concepts', [
        ['Signal Forms', 'Bind controls to fields in a signal model.', '/form-elements'],
        ['Form validation', 'Show errors after a field is touched.', '/form-with-hide-invalid'],
    ]),
    ...section('Agents', [
        [
            'Agent chat',
            'Keep the conversation open while you browse, filter inventory and review a proposal.',
            '/agent-chat',
        ],
        ['Agent actions', 'Run a tool, inspect its origin and review changes before applying them.', '/agent-actions'],
        ['MCP app', 'Preview the isolated inventory views used by an MCP host.', '/mcp-app'],
    ]),
    ...section('Data', [['Bulk review', 'Edit proposed changes and choose which ones to apply.']], 'controls'),
    ...section('Data', [
        ['Grid table', 'Span rows and columns to fit live controls beside their guidance.', '/grid-table'],
        ['Native table', 'Sort, pin and resize columns.', '/tables'],
        ['Infinite scrolling', 'Load more rows as you scroll.', '/tables-infinite-scrolling'],
        ['Timeline', 'Compare events in sequence.', '/timeline'],
    ]),
    ...section('Feedback & notifications', [
        ['Feedback', 'Pick an area, review context and share a report.', '/feedback'],
        ['Toasts', 'Announce an action without blocking the page.', '/toasts'],
        ['Popups', 'Open dialogs, confirmations and flyouts.', '/popups'],
        ['Status hub', 'Track pending actions and messages.', '/status-hub'],
    ]),
    ...section(
        'Navigation',
        [
            ['Portal shell · Changes layout', 'Explore a separate header, side menu and footer.', '/portal-shell'],
            ['Breadcrumbs', 'Show the path to the current page.', '/breadcrumb'],
            ['Lazy loading', 'Load a section on demand.', '/lazy'],
            ['Side panel', 'Open a drawer beside the current page.', '/sidepanel'],
            ['Sidebar shell', 'Collapse the sidebar or open it as a drawer.'],
            ['Top navigation', 'Move the menu into a drawer on narrow screens.'],
            ['Navigation tree', 'Expand branches and move with arrow keys.'],
            ['Menu bar', 'Open nested menus from a horizontal strip.'],
            ['Documentation shell', 'Track headings in a linked table of contents.'],
            ['Wizard', 'Guide users through a sequence of steps.'],
            ['Adaptive sheet', 'Edit the same note in a bottom sheet or a side drawer.'],
            ['Sheet', 'Open a panel from any of four edges.'],
            ['Regions', 'Toggle sections according to container width.'],
            ['Skip link', 'Skip navigation with the keyboard.'],
            ['Navigation list', 'Expand a group of links.'],
            ['Two column navigation', 'Navigate between headings.'],
            ['Table of contents', 'Jump to a section of a document.'],
        ],
        'navigation'
    ),
    ...section(
        'Desktop',
        [
            ['Workspace', 'Pin tabs and split the workspace.'],
            ['Pane group', 'Resize panels by dragging or typing.'],
            ['Command palette', 'Search commands with Ctrl or ⌘ + K.'],
            ['Keyboard shortcuts', 'Press ? to see available shortcuts.'],
            ['Context menu', 'Open actions with a right click or Shift + F10.'],
            ['Split button', 'Keep the main action next to its alternatives.'],
            ['Toolbar', 'Move excess actions into an overflow menu.'],
            ['Range selection', 'Extend a selection with Shift.'],
            ['Inline edit', 'Edit a value in place and cancel with Escape.'],
            ['Notification center', 'Review previous toasts and mark them as read.'],
        ],
        'desktop'
    ),
    ...section(
        'Mobile',
        [
            ['Mobile shell', 'Keep navigation within reach as content scrolls.'],
            ['Bottom navigation', 'Fit extra destinations into a menu.'],
            ['Snap points', 'Resize a bottom sheet in steps.'],
            ['Master and detail', 'Stack the list and detail view on small screens.'],
            ['Action bar', 'Keep primary actions in view.'],
            ['Pull to refresh', 'Refresh a list by touch or button.'],
            ['Swipe actions', 'Reveal actions without hiding keyboard access.'],
            ['Virtual list', 'Render the visible part of a long list.'],
        ],
        'mobile'
    ),
    ...section('Other', [['Resource keys', 'See fallback text for missing translations.', '/misc']]),
];

export type FeatureName = (typeof catalog)[number]['name'];
export const features: Feature[] = catalog;
export const featureRoutes = new Map(catalog.map((item) => [item.name, item.route]));

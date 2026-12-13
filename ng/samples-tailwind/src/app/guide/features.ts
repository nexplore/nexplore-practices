export interface Feature {
    name: string;
    group: string;
    description: string;
    route?: string;
}

function section(group: string, rows: [string, string, string?][]): Feature[] {
    return rows.map(([name, description, route]) => ({ name, group, description, route }));
}

export const features = [
    ...section('Layout & typography', [
        ['Typography', 'Compare headings, paragraphs and lists.', '/typography'],
        ['Expansion panels', 'Reveal supporting information on demand.', '/expansion-panels'],
        ['Tabs', 'Switch views horizontally or vertically.', '/tabs'],
        ['Card', 'Group related content and actions.'],
        ['Separator', 'Separate adjacent groups of content.'],
        ['Badge', 'Label a category, count or status.'],
    ]),
    ...section('Form controls', [
        ['Signal Forms', 'Show field errors and required labels.', '/form-elements'],
        ['Form validation', 'Show errors after a field is touched.', '/form-with-hide-invalid'],
        ['Buttons', 'Distinguish primary and secondary actions.', '/buttons'],
        ['Radio buttons', 'Choose one option from a group.', '/radio-buttons'],
        ['Checkboxes', 'Select one or more options.', '/checkboxes'],
    ]),
    ...section('Data', [
        ['Grid table', 'Turn rows into cards on small screens.', '/tables'],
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
    ...section('Navigation', [
        ['Breadcrumbs', 'Show the path to the current page.', '/breadcrumb'],
        ['Lazy loading', 'Load a section on demand.', '/lazy'],
        ['Side panel', 'Open a drawer beside the current page.', '/sidepanel'],
        ['Sidebar shell', 'Use fixed, collapsible, rail, floating, inset or dual sidebars.'],
        ['Top navigation', 'Move the menu into a drawer on narrow screens.'],
        ['Navigation tree', 'Expand branches and move with arrow keys.'],
        ['Menu bar', 'Open nested menus from a horizontal strip.'],
        ['Documentation shell', 'Track headings in a linked table of contents.'],
        ['Wizard', 'Guide users through a sequence of steps.'],
        ['Sheet', 'Open a panel from any of four edges.'],
        ['Regions', 'Toggle sections according to container width.'],
    ]),
    ...section('Desktop', [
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
    ]),
    ...section('Mobile', [
        ['Mobile shell', 'Keep navigation within reach as content scrolls.'],
        ['Bottom navigation', 'Fit extra destinations into a menu.'],
        ['Snap points', 'Resize a bottom sheet in steps.'],
        ['Master and detail', 'Stack the list and detail view on small screens.'],
        ['Action bar', 'Keep primary actions in view.'],
        ['Pull to refresh', 'Refresh a list by touch or button.'],
        ['Swipe actions', 'Reveal actions without hiding keyboard access.'],
        ['Virtual list', 'Render the visible part of a long list.'],
    ]),
    ...section('Other', [
        ['Resource keys', 'See fallback text for missing translations.', '/misc'],
    ]),
];

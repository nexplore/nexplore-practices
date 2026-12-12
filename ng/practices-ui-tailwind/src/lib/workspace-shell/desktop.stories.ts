import { signal } from '@angular/core';
import { CdkMenuModule } from '@angular/cdk/menu';
import { Meta, moduleMetadata, StoryObj } from '@storybook/angular';
import { PuiWorkspaceShellComponent, WorkspaceLayout } from './workspace-shell';
import { PuiPaneComponent, PuiPaneHandleComponent, PuiPaneGroupComponent } from '../panes/panes';
import { PuiShortcutDirective, PuiShortcutHelpDialogComponent } from '../shortcuts/shortcuts';
import { PuiCommandPaletteComponent, PuiCommandRegistry } from '../command-palette/command-palette';
import { PuiContextMenuDirective, PuiSplitButtonComponent } from '../desktop-menu/desktop-menu';
import { PuiToolbarComponent } from '../toolbar/toolbar';
import { PuiRangeSelectDirective, PuiRangeItemDirective } from '../range-select/range-select';
import { PuiInlineEditComponent, PuiEditableCellDirective } from '../inline-edit/inline-edit';
import { PuiNotificationCenterComponent } from '../notification-center/notification-center';
import { PuiToasterComponent } from '../toaster/toaster';
export default {
    title: 'PUI/Desktop',
    decorators: [
        moduleMetadata({
            imports: [
                PuiWorkspaceShellComponent,
                PuiPaneComponent,
                PuiPaneHandleComponent,
                PuiPaneGroupComponent,
                PuiShortcutDirective,
                PuiShortcutHelpDialogComponent,
                PuiCommandPaletteComponent,
                PuiContextMenuDirective,
                CdkMenuModule,
                PuiSplitButtonComponent,
                PuiToolbarComponent,
                PuiRangeSelectDirective,
                PuiRangeItemDirective,
                PuiInlineEditComponent,
                PuiEditableCellDirective,
                PuiNotificationCenterComponent,
                PuiToasterComponent,
            ],
        }),
    ],
} satisfies Meta;
function stack(id: string, names: string[]): WorkspaceLayout {
    return { kind: 'tabs', id, active: names[0], tabs: names.map((title) => ({ id: title, title })) };
}
function story(template: string): StoryObj {
    return {
        render: () => {
            const result = signal('');
            const actions = ['New', 'Open', 'Save', 'Save as', 'Print', 'Share', 'Export', 'Archive', 'Delete'].map(
                (label) => ({ id: label, label, run: () => result.set(label) }),
            );
            const workspace: WorkspaceLayout = {
                id: 'root',
                kind: 'split',
                orientation: 'horizontal',
                ratio: 0.55,
                first: stack('editor', ['Guide', 'Notes', 'Readme']),
                second: {
                    kind: 'split',
                    id: 'tools',
                    orientation: 'vertical',
                    ratio: 0.6,
                    first: stack('preview', ['Preview', 'Outline']),
                    second: stack('output', ['Log']),
                },
            };
            const registry = new PuiCommandRegistry();
            actions.forEach((action) => registry.register(action));
            registry.register({ id: 'tools', label: 'Tools', children: actions });
            return {
                template,
                props: { workspace, result, actions },
                moduleMetadata: { providers: [{ provide: PuiCommandRegistry, useValue: registry }] },
            };
        },
    };
}
export const PaneGroup = story(
    '<pui-pane-group [collapsible]="true"><pui-pane titleKey="List">List</pui-pane><pui-pane-handle/><pui-pane titleKey="Details">Details</pui-pane></pui-pane-group>',
);
export const Workspace = story(
    '<pui-workspace-shell class="h-96" [(layout)]="workspace"><ng-template let-tab>{{tab.title}}</ng-template></pui-workspace-shell>',
);
export const Shortcuts = story(
    `<button puiShortcut="g d" shortcutLabel="Documents" (click)="result.set('Documents')">Documents</button><button (click)="help.open.set(true)">Shortcuts</button><pui-shortcut-help-dialog #help/>{{result()}}`,
);
export const Palette = story(
    '<button (click)="palette.open.set(true)">Commands</button><pui-command-palette #palette/>{{result()}}',
);
export const ContextMenu = story(
    '<div [puiContextMenu]="menu">Document</div><ng-template #menu><div cdkMenu class="pui-split-menu">@for(action of actions;track action){<button cdkMenuItem (cdkMenuItemTriggered)="action.run()">{{action.label}}</button>}</div></ng-template>{{result()}}',
);
export const SplitButton = story('<pui-split-button [primary]="actions[0]" [options]="actions.slice(1)"/>{{result()}}');
export const Overflow = story('<div class="max-w-xs"><pui-toolbar [actions]="actions"/></div>{{result()}}');
export const RangeSelection = story(
    '<div role="listbox" aria-multiselectable="true" [puiRangeSelect]="actions" #list="puiRangeSelect">@for(action of actions;track action){<div role="option" [puiRangeItem]="action">{{action.label}}</div>}</div>{{list.selectedItems().length}}',
);
export const InlineEdit = story('<div puiEditableCell><pui-inline-edit value="Draft"/></div>');
export const Notifications = story(
    `<button (click)="stack.service.show('Saved')">Save</button><pui-toaster #stack/><pui-notification-center/>`,
);

import { signal } from '@angular/core';
import { CdkMenuModule } from '@angular/cdk/menu';
import { Meta, moduleMetadata, StoryObj } from '@storybook/angular';
import { PuiWorkspaceShellComponent, WorkspaceLayout } from './workspace-shell';
import { PuiPaneComponent, PuiPaneHandleComponent, PuiPaneGroupComponent } from '../panes/panes';
import { PuiActionDirective, PuiActionRegistry } from '../actions/registry';
import { PuiShortcutHelpDialogComponent } from '../shortcuts/shortcuts';
import { PuiCommandPaletteComponent } from '../command-palette/command-palette';
import { PuiContextMenuDirective, PuiSplitButtonComponent } from '../desktop-menu/desktop-menu';
import { PuiToolbarActionComponent, PuiToolbarComponent, PuiToolbarGroupComponent } from '../toolbar/toolbar';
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
                PuiActionDirective,
                PuiShortcutHelpDialogComponent,
                PuiCommandPaletteComponent,
                PuiContextMenuDirective,
                CdkMenuModule,
                PuiSplitButtonComponent,
                PuiToolbarComponent,
                PuiToolbarGroupComponent,
                PuiToolbarActionComponent,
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
                (label) => ({
                    id: label,
                    title: label,
                    annotations: { readOnlyHint: true },
                    run: () => result.set(label),
                })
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
            const createRegistry = () => {
                const registry = new PuiActionRegistry();
                actions.forEach((action) => registry.register(action));
                registry.register({ id: 'tools', title: 'Tools', children: actions });
                registry.register({
                    id: 'documents',
                    title: 'Documents',
                    shortcut: 'g d',
                    annotations: { readOnlyHint: true },
                    run: () => result.set('Documents'),
                });
                return registry;
            };
            return {
                template,
                props: {
                    workspace,
                    result,
                    actions,
                    documents: {
                        Guide: 'Open a document from the tab strip. Pin it to keep it at the start, or drag a tab to change the order.',
                        Notes: 'Each split keeps its own active tab and size.',
                        Readme: 'On a small screen the document switcher lists tabs from every pane.',
                        Preview: 'The editor and preview share a horizontal split. The log sits below this pane.',
                        Outline: 'Guide · Notes · Readme',
                        Log: 'Workspace loaded · 3 panes · 6 documents',
                    },
                },
                moduleMetadata: { providers: [{ provide: PuiActionRegistry, useFactory: createRegistry }] },
            };
        },
    };
}
export const PaneGroup = story(
    `<pui-pane-group [collapsible]="true"><pui-pane titleKey="List"><article class="story-page"><h2>Documents</h2>@for(name of ['Guide','Notes','Readme'];track name){<button class="story-row w-full" (click)="result.set(name)">{{name}}</button>}</article></pui-pane><pui-pane-handle/><pui-pane titleKey="Details"><article class="story-page"><h2>{{result() || 'Guide'}}</h2>{{documents[result() || 'Guide']}}</article></pui-pane></pui-pane-group>`
);
export const Workspace = story(
    `<pui-workspace-shell [(layout)]="workspace"><ng-template let-tab><h2 class="text-xl">{{tab.title}}</h2><p>{{documents[tab.title]}}</p>@if(tab.title==='Guide'){<h3 class="mt-6 text-base">Layout</h3>@for(name of ['Editor','Preview','Log']; track name){<div class="story-row">{{name}}</div>}}</ng-template></pui-workspace-shell>`
);
export const Shortcuts = story(
    `<button puiAction="documents">Documents</button><button (click)="help.open.set(true)">Shortcuts</button><pui-shortcut-help-dialog #help/>{{result()}}`
);
export const Palette = story(
    '<button (click)="palette.open.set(true)">Commands · Ctrl / ⌘ K</button><pui-command-palette #palette/>{{result()}}'
);
export const ContextMenu = story(
    '<div tabindex="0" class="story-row" [puiContextMenu]="menu">Workspace guide<small>Context menu · Shift + F10</small></div><ng-template #menu><div cdkMenu class="pui-split-menu">@for(action of actions;track action){<button cdkMenuItem [puiAction]="action.id">{{action.title}}</button>}</div></ng-template>{{result()}}'
);
export const SplitButton = story(`
    <pui-split-button>
        <button type="button" (click)="result.set('Save')">Save</button>
        <ng-template>
            <div cdkMenu class="pui-split-menu">
                <button cdkMenuItem (cdkMenuItemTriggered)="result.set('Save as')">Save as</button>
                <button cdkMenuItem (cdkMenuItemTriggered)="result.set('Export')">Export</button>
            </div>
        </ng-template>
    </pui-split-button>
    <p role="status">{{result()}}</p>`);
export const Overflow = story(`<div class="resize-x overflow-auto max-w-full w-80">
    <pui-toolbar>
        <pui-toolbar-action label="New" (triggered)="result.set('New')" />
        <pui-toolbar-group label="File">
            <pui-toolbar-action label="Open" (triggered)="result.set('Open')" />
            <pui-toolbar-action label="Save" (triggered)="result.set('Save')" />
        </pui-toolbar-group>
        <pui-toolbar-group label="Share">
            <pui-toolbar-action label="Print" (triggered)="result.set('Print')" />
            <pui-toolbar-action label="Export" (triggered)="result.set('Export')" />
        </pui-toolbar-group>
    </pui-toolbar></div>{{result()}}`);
export const RangeSelection = story(
    '<div role="listbox" aria-label="Actions" aria-multiselectable="true" [puiRangeSelect]="actions" #list="puiRangeSelect">@for(action of actions;track action){<div role="option" [puiRangeItem]="action">{{action.title}}</div>}</div>{{list.selectedItems().length}}'
);
export const InlineEdit = story(
    '<div class="story-row" puiEditableCell>Document title<pui-inline-edit value="Workspace guide"/></div>'
);
export const Notifications = story(
    `<button (click)="stack.service.show('Workspace guide saved', {group:'Documents'})">Save guide</button><pui-toaster #stack/><pui-notification-center/>`
);

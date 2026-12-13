import { CdkMenuModule } from '@angular/cdk/menu';
import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
    PuiButtonDirective,
    PuiWorkspaceShellComponent,
    WorkspaceLayout,
    PuiPaneGroupComponent,
    PuiPaneComponent,
    PuiPaneHandleComponent,
    PuiShortcutDirective,
    PuiContextMenuDirective,
    PuiIconComponent,
    PuiSplitButtonComponent,
    PuiToolbarComponent,
    PuiToolbarGroupComponent,
    PuiToolbarActionComponent,
    PuiRangeSelectDirective,
    PuiRangeItemDirective,
    PuiInlineEditComponent,
    PuiEditableCellDirective,
    PuiNotificationCenterComponent,
} from '@nexplore/practices-ui-tailwind';

@Component({
    selector: 'app-desktop-demo',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        CdkMenuModule,
        PuiButtonDirective,
        PuiWorkspaceShellComponent,
        PuiPaneGroupComponent,
        PuiPaneComponent,
        PuiPaneHandleComponent,
        PuiShortcutDirective,
        PuiContextMenuDirective,
        PuiIconComponent,
        PuiSplitButtonComponent,
        PuiToolbarComponent,
        PuiToolbarGroupComponent,
        PuiToolbarActionComponent,
        PuiRangeSelectDirective,
        PuiRangeItemDirective,
        PuiInlineEditComponent,
        PuiEditableCellDirective,
        PuiNotificationCenterComponent,
    ],
    host: { class: 'grid min-w-0 grid-cols-1 gap-control-padding-x' },
    template: `
        @switch (path) {
            @case ('workspace') {
                <pui-workspace-shell [(layout)]="workspace"
                    ><ng-template let-tab
                        ><h2>{{ tab.title }}</h2>
                        <p>{{ documents[tab.id] }}</p></ng-template
                    ></pui-workspace-shell
                >
            }
            @case ('pane-group') {
                <pui-pane-group [collapsible]="true" class="h-72"
                    ><pui-pane titleKey="Documents">
                        <div class="grid gap-stack-gap p-2">
                            @for (name of names; track name) {
                                <button puiButton (click)="document.set(name)">{{ name }}</button>
                            }
                        </div> </pui-pane
                    ><pui-pane-handle /><pui-pane titleKey="Details"
                        ><p class="p-2">{{ documents[document()] }}</p></pui-pane
                    ></pui-pane-group
                >
            }
            @case ('keyboard-shortcuts') {
                <button puiButton puiShortcut="g d" shortcutLabel="Documents" (click)="result.set('Documents opened')">
                    Documents · G D
                </button>
            }
            @case ('context-menu') {
                <button class="flex w-full max-w-lg items-center gap-3 rounded-surface-md bg-muted p-control-padding-x text-start hover:bg-surface-hover"
                    [puiContextMenu]="menu" #trigger="puiContextMenu" (click)="trigger.open()">
                    <pui-icon name="file" class="text-primary" />
                    <span class="flex-1">Component guide<span class="block text-sm text-muted-foreground">Document actions · Shift + F10</span></span>
                    <pui-icon name="more" />
                </button>
                <ng-template #menu
                    ><div cdkMenu class="pui-split-menu" aria-label="Document actions">
                        <button cdkMenuItem (cdkMenuItemTriggered)="pinned.set(!pinned())">
                            <pui-icon name="pin" size="s" />{{ pinned() ? 'Unpin' : 'Pin to top' }}
                        </button>
                        <button cdkMenuItem (cdkMenuItemTriggered)="copies.update(increment)">
                            <pui-icon name="file" size="s" />Duplicate
                        </button>
                        <div role="separator"></div>
                        <button cdkMenuItem (cdkMenuItemTriggered)="pinned.set(false); copies.set(0)" [cdkMenuItemDisabled]="!pinned() && !copies()">
                            <pui-icon name="arrow-left" size="s" />Reset example
                        </button>
                    </div></ng-template
                >
                <div role="status" class="text-sm text-muted-foreground">
                    @if (pinned()) { Pinned }
                    @if (copies()) { Copies: {{ copies() }} }
                </div>
            }
            @case ('split-button') {
                <pui-split-button
                    ><button type="button" (click)="result.set('Saved')">Save</button>
                    <ng-template
                        ><div cdkMenu class="pui-split-menu">
                            <button cdkMenuItem (cdkMenuItemTriggered)="result.set('Copy saved')">Save a copy</button>
                        </div></ng-template
                    >
                </pui-split-button>
            }
            @case ('toolbar') {
                <div class="min-w-0 w-full max-w-80 overflow-auto" [class.resize-x]="!preview()">
                    <pui-toolbar>
                        <pui-toolbar-action label="New" (triggered)="result.set('New')" />
                        <pui-toolbar-group label="File">
                            @for (action of actions; track action) {
                                <pui-toolbar-action [label]="action" (triggered)="result.set(action)" />
                            }
                        </pui-toolbar-group>
                    </pui-toolbar>
                </div>
            }
            @case ('range-selection') {
                <div
                    role="listbox"
                    aria-label="Documents"
                    aria-multiselectable="true"
                    [puiRangeSelect]="names"
                    #list="puiRangeSelect"
                >
                    @for (name of names; track name) {
                        <div
                            class="cursor-pointer rounded-field p-3 aria-selected:bg-accent"
                            role="option"
                            [attr.aria-selected]="list.selectedItems().includes(name)"
                            [puiRangeItem]="name"
                        >
                            {{ name }}
                        </div>
                    }
                </div>
                <p role="status">{{ list.selectedItems().length }} selected</p>
            }
            @case ('inline-edit') {
                <div puiEditableCell>Document title <pui-inline-edit value="Workspace guide" /></div>
            }
            @case ('notification-center') {
                <div class="flex items-center gap-stack-gap">
                    <button puiButton (click)="center.service.show('Guide saved', { group: 'Documents' })">
                        Save guide</button
                    ><pui-notification-center #center />
                </div>
            }
        }
        @if (result()) {
            <p role="status">{{ result() }}</p>
        }
    `,
})
export class DesktopDemo {
    readonly preview = input<string>();
    private readonly _route = inject(ActivatedRoute);
    get path() {
        return this.preview() ?? this._route.snapshot.routeConfig?.path;
    }
    readonly result = signal('');
    readonly pinned = signal(false);
    readonly copies = signal(0);
    readonly increment = (count: number) => count + 1;
    readonly actions = ['Open', 'Save', 'Print', 'Share', 'Export'];
    readonly document = signal('Guide');
    readonly documents: Record<string, string> = {
        Guide: 'Pin a tab to keep it at the start.',
        Notes: 'Each pane keeps its own active tab.',
        Preview: 'Drag the divider to resize the preview.',
    };
    readonly names = Object.keys(this.documents);
    readonly workspace = signal<WorkspaceLayout>({
        kind: 'split',
        id: 'root',
        orientation: 'horizontal',
        ratio: 0.55,
        first: {
            kind: 'tabs',
            id: 'editor',
            active: 'Guide',
            tabs: this.names.slice(0, 2).map((title) => ({ id: title, title })),
        },
        second: { kind: 'tabs', id: 'preview', active: 'Preview', tabs: [{ id: 'Preview', title: 'Preview' }] },
    });
}

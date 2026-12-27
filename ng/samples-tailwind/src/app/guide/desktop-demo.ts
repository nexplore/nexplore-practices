import { CdkMenuModule } from '@angular/cdk/menu';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal, effect } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { ActivatedRoute } from '@angular/router';
import {
    PuiButtonDirective,
    PuiWorkspaceShellComponent,
    WorkspaceLayout,
    tabStacks,
    updateLayout,
    PuiPaneGroupComponent,
    PuiPaneComponent,
    PuiPaneHandleComponent,
    PuiActionRegistry,
    PuiActionDirective,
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
        FormField,
        PuiPaneGroupComponent,
        PuiPaneComponent,
        PuiPaneHandleComponent,
        PuiActionDirective,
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
                <div class="gap-x-action-gap flex flex-wrap items-center gap-y-2">
                    <strong class="me-auto">Workshop invitation</strong>
                    @for (title of closed(); track title) {
                        <button puiButton (click)="reopen(title)">Open {{ title }}</button>
                    }
                </div>
                <pui-workspace-shell
                    class="h-[clamp(21rem,52dvh,36rem)]"
                    [layout]="layout()"
                    (layoutChange)="workspace.set($event)"
                    [(activePane)]="pane"
                >
                    <ng-template let-tab>
                        @if (tab.id === 'Preview') {
                            <article class="grid gap-4 [overflow-wrap:anywhere]">
                                <div class="text-sm text-muted-foreground">Thursday · 14:00–16:00 · Studio 3</div>
                                <h2 class="text-xl font-semibold">Designing for small screens</h2>
                                <p class="whitespace-pre-wrap">{{ drafts().Welcome }}</p>
                                <h3 class="font-semibold">Agenda</h3>
                                <p class="whitespace-pre-wrap">{{ drafts().Agenda }}</p>
                            </article>
                        } @else {
                            <div class="grid min-w-0 gap-3">
                                <label class="grid gap-2 font-medium">
                                    {{ tab.title }} text
                                    <textarea
                                        class="rounded-field border-input bg-surface min-h-24 w-full min-w-0 resize-none border p-2 font-normal [field-sizing:content]"
                                        [formField]="tab.id === 'Agenda' ? fields.Agenda : fields.Welcome"
                                    ></textarea>
                                </label>
                                @if (tab.dirty) {
                                    <div class="gap-x-action-gap flex flex-wrap items-center gap-y-2">
                                        <button puiButton variant="primary" (click)="apply(tab.id)">
                                            Keep changes
                                        </button>
                                        <button puiButton (click)="revert(tab.id)">Revert</button>
                                    </div>
                                    <small role="status" class="text-muted-foreground"
                                        >Keep or revert changes before closing.</small
                                    >
                                }
                            </div>
                        }
                    </ng-template>
                </pui-workspace-shell>
            }
            @case ('pane-group') {
                <pui-pane-group [collapsible]="true" class="h-72"
                    ><pui-pane titleKey="Documents">
                        <div class="gap-stack-gap grid p-2">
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
                <button puiButton puiAction="demo.documents">Documents · G D</button>
            }
            @case ('context-menu') {
                <button
                    class="rounded-surface-md bg-muted p-control-padding-x hover:bg-surface-hover flex w-full max-w-lg items-center gap-3 text-start"
                    [puiContextMenu]="menu"
                    #trigger="puiContextMenu"
                    (click)="trigger.open()"
                >
                    <pui-icon name="file" class="text-primary" />
                    <span class="flex-1"
                        >Component guide<span class="text-sm text-muted-foreground block"
                            >Document actions · Shift + F10</span
                        ></span
                    >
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
                        <button
                            cdkMenuItem
                            (cdkMenuItemTriggered)="pinned.set(false); copies.set(0)"
                            [cdkMenuItemDisabled]="!pinned() && !copies()"
                        >
                            <pui-icon name="arrow-left" size="s" />Reset example
                        </button>
                    </div></ng-template
                >
                <div role="status" class="text-sm text-muted-foreground">
                    @if (pinned()) {
                        Pinned
                    }
                    @if (copies()) {
                        Copies: {{ copies() }}
                    }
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
                <div class="w-full min-w-0 max-w-80 overflow-auto" [class.resize-x]="!preview()">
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
                            class="rounded-field aria-selected:bg-accent cursor-pointer p-3"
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
                <div class="gap-y-stack-gap gap-x-action-gap flex items-center">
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
    constructor() {
        const registry = inject(PuiActionRegistry);
        effect((cleanup) => {
            if (this.path !== 'keyboard-shortcuts') return;
            cleanup(
                registry.register({
                    id: 'demo.documents',
                    title: 'Practices.Blocks_documents',
                    shortcut: 'g d',
                    annotations: { readOnlyHint: true },
                    run: () => this.result.set('Documents opened'),
                })
            );
        });
    }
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
    readonly pane = signal<string | undefined>('editor');
    readonly drafts = signal({
        Welcome:
            'Bring a phone and a screen you want to improve. We’ll test it together, then sketch a simpler version.',
        Agenda: '14:00   Test the current design\n14:30   Sketch in pairs\n15:30   Share the results',
    });
    readonly kept = signal(this.drafts());
    readonly fields = form(this.drafts);
    readonly titles = ['Welcome', 'Agenda', 'Preview'];
    readonly workspace = signal<WorkspaceLayout>({
        kind: 'split',
        id: 'root',
        orientation: 'horizontal',
        ratio: 0.55,
        first: {
            kind: 'tabs',
            id: 'editor',
            active: 'Welcome',
            tabs: this.titles.slice(0, 2).map((title) => ({ id: title, title })),
        },
        second: { kind: 'tabs', id: 'preview', active: 'Preview', tabs: [{ id: 'Preview', title: 'Preview' }] },
    });
    readonly closed = computed(() => {
        const open = tabStacks(this.workspace()).flatMap((stack) => stack.tabs.map((tab) => tab.id));
        return this.titles.filter((title) => !open.includes(title));
    });
    readonly layout = computed(() => {
        let layout = this.workspace();
        for (const stack of tabStacks(layout)) {
            const tabs = stack.tabs.map((tab) => ({
                ...tab,
                dirty: (tab.id === 'Welcome' || tab.id === 'Agenda') && this.drafts()[tab.id] !== this.kept()[tab.id],
            }));
            layout = updateLayout(layout, stack.id, () => ({ ...stack, tabs }));
        }
        return layout;
    });

    apply(id: 'Welcome' | 'Agenda') {
        this.kept.update((values) => ({ ...values, [id]: this.drafts()[id] }));
    }

    revert(id: 'Welcome' | 'Agenda') {
        this.drafts.update((values) => ({ ...values, [id]: this.kept()[id] }));
    }

    reopen(title: string) {
        const stacks = tabStacks(this.workspace());
        const target = stacks.find((stack) => stack.id === this.pane()) ?? stacks[0];
        this.workspace.update((layout) =>
            updateLayout(layout, target.id, () => ({
                ...target,
                active: title,
                tabs: [...target.tabs, { id: title, title }],
            }))
        );
        this.pane.set(target.id);
    }
}

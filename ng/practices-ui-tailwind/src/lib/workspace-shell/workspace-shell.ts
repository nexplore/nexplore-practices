import { ChangeDetectionStrategy, Component, computed, contentChild, inject, model, TemplateRef } from '@angular/core';
import { PuiSheetComponent } from '../sheet/sheet';
import { NgTemplateOutlet } from '@angular/common';
import { CdkDrag, CdkDropList } from '@angular/cdk/drag-drop';
import { PaneDirection, PuiPaneComponent, PuiPaneGroupComponent, PuiPaneHandleComponent } from '../panes/panes';
import { PuiShellResponsiveDirective, ShellCore } from '../shell-core/shell-core';
import { PuiIconComponent } from '../icons/icon.component';
import { injectLabel } from '../labels/labels';
export interface WorkspaceTab {
    id: string;
    title: string;
    pinned?: boolean;
    dirty?: boolean;
}
export interface TabStack {
    kind: 'tabs';
    id: string;
    tabs: readonly WorkspaceTab[];
    active: string | null;
}
export interface WorkspaceSplit {
    kind: 'split';
    id: string;
    orientation: PaneDirection;
    ratio: number;
    first: WorkspaceLayout;
    second: WorkspaceLayout;
}
export type WorkspaceLayout = TabStack | WorkspaceSplit;
export function tabStacks(node: WorkspaceLayout): TabStack[] {
    return node.kind === 'tabs' ? [node] : [...tabStacks(node.first), ...tabStacks(node.second)];
}
export function updateLayout(
    tree: WorkspaceLayout,
    id: string,
    update: (node: WorkspaceLayout) => WorkspaceLayout,
): WorkspaceLayout {
    if (tree.id === id) return update(tree);
    if (tree.kind === 'tabs') return tree;
    const first = updateLayout(tree.first, id, update);
    const second = updateLayout(tree.second, id, update);
    return first === tree.first && second === tree.second ? tree : { ...tree, first, second };
}
export function moveTab(stack: TabStack, from: number, to: number): TabStack {
    const tabs = [...stack.tabs];
    const tab = tabs[from];
    if (!tab) return stack;
    tabs.splice(from, 1);
    const boundary = tabs.filter((item) => item.pinned).length;
    const target = tab.pinned ? Math.min(boundary, to) : Math.max(boundary, to);
    tabs.splice(Math.max(0, target), 0, tab);
    return { ...stack, tabs };
}
export function closeTab(stack: TabStack, index: number): TabStack {
    const tab = stack.tabs[index];
    if (!tab || tab.pinned) return stack;
    const tabs = stack.tabs.filter((item) => item.id !== tab.id);
    return {
        ...stack,
        tabs,
        active: tab.id === stack.active ? ((tabs[index] ?? tabs[index - 1])?.id ?? null) : stack.active,
    };
}
@Component({
    selector: 'pui-workspace-shell',
    changeDetection: ChangeDetectionStrategy.OnPush,
    hostDirectives: [PuiShellResponsiveDirective],
    imports: [
        PuiPaneGroupComponent,
        PuiSheetComponent,
        PuiPaneComponent,
        PuiPaneHandleComponent,
        NgTemplateOutlet,
        CdkDrag,
        CdkDropList,
        PuiIconComponent,
    ],
    host: { class: 'pui-workspace-shell' },
    template: `@if (core.compact()) {
            @if (compactStack(); as stack) {
                <ng-container *ngTemplateOutlet="branch; context: { $implicit: stack }" />
            }
        } @else {
            <ng-container *ngTemplateOutlet="branch; context: { $implicit: layout() }" />
        }
        <ng-template #branch let-node>
            @if (node.kind === 'split') {
                <pui-pane-group
                    [orientation]="node.orientation"
                    [ratio]="node.ratio"
                    (ratioChange)="resize(node.id, $event)"
                >
                    <pui-pane titleKey="Practices.Blocks_documents"
                        ><ng-container *ngTemplateOutlet="branch; context: { $implicit: node.first }" /></pui-pane
                    ><pui-pane-handle /><pui-pane titleKey="Practices.Blocks_documents"
                        ><ng-container *ngTemplateOutlet="branch; context: { $implicit: node.second }" /></pui-pane
                ></pui-pane-group>
            } @else {
                <div class="pui-doc-bar">
                    @if (core.compact()) {
                        <button
                            type="button"
                            class="pui-doc-switch"
                            aria-haspopup="dialog"
                            (click)="switcher.open.set(true)"
                        >
                            @for (tab of node.tabs; track tab.id) {
                                @if (tab.id === node.active) {
                                    <span>{{ label(tab.title) }}</span>
                                }
                            }
                            <pui-icon name="chevron-down" />
                        </button>
                        <pui-sheet #switcher side="bottom" titleKey="Practices.Blocks_documents">
                            @for (stack of stacks(); track stack.id) {
                                @for (tab of stack.tabs; track tab.id) {
                                    <button
                                        type="button"
                                        class="pui-doc-option"
                                        [attr.aria-current]="(node.id === stack.id && tab.id === node.active) || null"
                                        (click)="activate(stack, tab.id); switcher.open.set(false)"
                                    >
                                        {{ label(tab.title) }}
                                    </button>
                                }
                            }
                        </pui-sheet>
                    } @else {
                        <div
                            class="pui-doc-tabs"
                            cdkDropList
                            cdkDropListOrientation="horizontal"
                            (cdkDropListDropped)="move(node, $event.previousIndex, $event.currentIndex)"
                            role="tablist"
                            [attr.aria-label]="label('Practices.Blocks_documents')"
                        >
                            @for (tab of node.tabs; track tab.id; let index = $index) {
                                <div cdkDrag [attr.data-pinned]="!!tab.pinned">
                                    <button
                                        type="button"
                                        role="tab"
                                        [attr.aria-selected]="tab.id === node.active"
                                        [attr.tabindex]="tab.id === node.active ? 0 : -1"
                                        (keydown)="key($event, node, index)"
                                        (click)="activate(node, tab.id)"
                                    >
                                        {{ label(tab.title) }}
                                        @if (tab.dirty) {
                                            <span [attr.title]="label('Practices.Blocks_modified')">•</span>
                                        }
                                    </button>
                                </div>
                            }
                        </div>
                    }
                    @for (tab of node.tabs; track tab.id; let index = $index) {
                        @if (tab.id === node.active) {
                            <button
                                type="button"
                                (click)="pin(node, index)"
                                [attr.aria-pressed]="!!tab.pinned"
                                [attr.aria-label]="label('Practices.Blocks_pin') + ' ' + label(tab.title)"
                                [title]="
                                    label(tab.pinned ? 'Practices.Blocks_unpin' : 'Practices.Blocks_pin') +
                                    ' ' +
                                    label(tab.title)
                                "
                            >
                                <pui-icon name="pin" />
                            </button>
                            @if (!tab.pinned) {
                                <button
                                    type="button"
                                    [attr.aria-label]="label('Practices.Blocks_close') + ' ' + label(tab.title)"
                                    (click)="close(node, index)"
                                >
                                    <pui-icon name="close" />
                                </button>
                            }
                        }
                    }
                </div>
                @for (tab of node.tabs; track tab.id) {
                    @if (tab.id === node.active) {
                        <section
                            class="pui-doc-content"
                            [attr.role]="core.compact() ? 'region' : 'tabpanel'"
                            [attr.aria-label]="label(tab.title)"
                        >
                            <ng-container *ngTemplateOutlet="document(); context: { $implicit: tab, stack: node.id }" />
                        </section>
                    }
                }
            }
        </ng-template>`,
})
export class PuiWorkspaceShellComponent {
    readonly layout = model.required<WorkspaceLayout>();
    readonly document = contentChild.required(TemplateRef);
    readonly label = injectLabel();
    readonly core = inject(ShellCore);
    readonly stacks = computed(() => tabStacks(this.layout()).filter((stack) => stack.tabs.length));
    readonly compactStack = computed(
        () => this.stacks().find((stack) => stack.id === this.core.activePane()) ?? this.stacks()[0],
    );
    private set(stack: TabStack) {
        this.layout.update((tree) => updateLayout(tree, stack.id, () => stack));
    }
    resize(id: string, ratio: number) {
        this.layout.update((tree) =>
            updateLayout(tree, id, (node) => (node.kind === 'split' ? { ...node, ratio } : node)),
        );
    }
    activate(stack: TabStack, id: string) {
        this.set({ ...stack, active: id });
        this.core.activePane.set(stack.id);
    }
    move(stack: TabStack, from: number, to: number) {
        this.set(moveTab(stack, from, to));
    }
    close(stack: TabStack, index: number) {
        this.set(closeTab(stack, index));
    }
    pin(stack: TabStack, index: number) {
        const tabs = stack.tabs.map((tab, position) => (position === index ? { ...tab, pinned: !tab.pinned } : tab));
        this.set(moveTab({ ...stack, tabs }, index, tabs[index].pinned ? 0 : tabs.length));
    }
    key(event: KeyboardEvent, stack: TabStack, index: number) {
        const length = stack.tabs.length;
        const keys: Record<string, number> = {
            ArrowRight: (index + 1) % length,
            ArrowLeft: (index + length - 1) % length,
            Home: 0,
            End: length - 1,
        };
        const target = event.currentTarget as HTMLElement;
        if (event.key === 'Delete') {
            this.close(stack, index);
            return;
        }
        if (!(event.key in keys)) return;
        event.preventDefault();
        const next = keys[event.key];
        if (event.shiftKey) this.move(stack, index, next);
        else {
            this.activate(stack, stack.tabs[next].id);
            target.closest('[role=tablist]')?.querySelectorAll<HTMLElement>('[role=tab]')[next]?.focus();
        }
    }
}

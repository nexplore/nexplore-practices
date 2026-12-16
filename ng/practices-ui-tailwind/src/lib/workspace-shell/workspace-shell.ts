import {
    afterNextRender,
    afterRenderEffect,
    ChangeDetectionStrategy,
    Component,
    computed,
    contentChild,
    Directive,
    ElementRef,
    inject,
    Injector,
    input,
    model,
    signal,
    TemplateRef,
} from '@angular/core';
import { PuiSheetComponent } from '../sheet/sheet';
import { NgTemplateOutlet } from '@angular/common';
import { CdkDrag, CdkDragHandle, CdkDropList, CdkDropListGroup } from '@angular/cdk/drag-drop';
import { PuiContextMenuDirective } from '../desktop-menu/desktop-menu';
import { PuiObserveSizeDirective } from '../util/observe-size.directive';
import { CdkMenuModule } from '@angular/cdk/menu';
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
    update: (node: WorkspaceLayout) => WorkspaceLayout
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
    if (!tab || tab.pinned || tab.dirty) return stack;
    return detach(stack, index);
}
function replaceStack(tree: WorkspaceLayout, stack: TabStack): WorkspaceLayout {
    if (tree.kind === 'tabs') return tree.id === stack.id ? stack : tree;
    if (!stack.tabs.length) {
        if (tree.first.id === stack.id) return tree.second;
        if (tree.second.id === stack.id) return tree.first;
    }
    const first = replaceStack(tree.first, stack);
    const second = replaceStack(tree.second, stack);
    return first === tree.first && second === tree.second ? tree : { ...tree, first, second };
}

function detach(stack: TabStack, index: number): TabStack {
    const tabs = stack.tabs.filter((_, position) => position !== index);
    return {
        ...stack,
        tabs,
        active: stack.active === stack.tabs[index].id ? ((tabs[index] ?? tabs[index - 1])?.id ?? null) : stack.active,
    };
}

type Edge = 'left' | 'right' | 'up' | 'down';
const direction = (edge: Edge): PaneDirection => (edge === 'left' || edge === 'right' ? 'horizontal' : 'vertical');

function span(node: WorkspaceLayout, axis: PaneDirection, extra?: string): number {
    if (node.kind === 'tabs') return node.id === extra ? 2 : 1;
    const first = span(node.first, axis, extra);
    const second = span(node.second, axis, extra);
    return node.orientation === axis ? first + second : Math.max(first, second);
}

@Directive({ selector: '[puiRevealTab]' })
class RevealTabDirective {
    readonly puiRevealTab = input.required<boolean>();

    constructor() {
        const tab = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
        const nearest = { block: 'nearest', inline: 'nearest', container: 'nearest' } as const;
        afterRenderEffect(() => {
            if (this.puiRevealTab()) tab.scrollIntoView?.(nearest);
        });
    }
}

@Component({
    selector: 'pui-workspace-shell',
    changeDetection: ChangeDetectionStrategy.OnPush,
    hostDirectives: [PuiShellResponsiveDirective, CdkDropListGroup],
    imports: [
        RevealTabDirective,
        PuiPaneGroupComponent,
        PuiSheetComponent,
        PuiPaneComponent,
        PuiPaneHandleComponent,
        NgTemplateOutlet,
        CdkDrag,
        CdkDragHandle,
        PuiContextMenuDirective,
        CdkDropList,
        CdkMenuModule,
        PuiIconComponent,
    ],
    host: { class: 'pui-workspace-shell', '[attr.data-dragging]': 'dragging() ? true : null' },
    template: `@if (compact()) {
            @if (compactStack(); as stack) {
                <ng-container *ngTemplateOutlet="branch; context: { $implicit: stack }" />
            } @else {
                <p class="pui-doc-empty" tabindex="-1">{{ label('Practices.Blocks_noDocuments') }}</p>
            }
        } @else {
            <ng-container *ngTemplateOutlet="branch; context: { $implicit: layout() }" />
        }
        <ng-template #branch let-node>
            @if (node.kind === 'split') {
                <pui-pane-group
                    [minimum]="limits().get(node.id)?.min ?? 0.1"
                    [maximum]="limits().get(node.id)?.max ?? 0.9"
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
                <div
                    class="pui-doc-group"
                    [attr.data-active]="node.id === compactStack()?.id"
                    (focusin)="activePane.set(node.id)"
                >
                    <div class="pui-doc-bar">
                        @if (compact()) {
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
                                            [attr.aria-current]="
                                                (node.id === stack.id && tab.id === node.active) || null
                                            "
                                            (click)="activate(stack, tab.id); switcher.open.set(false)"
                                        >
                                            {{ label(tab.title) }}
                                            @if (tab.pinned) {
                                                <pui-icon
                                                    name="pin"
                                                    size="xs"
                                                    [label]="label('Practices.Blocks_pinned')"
                                                />
                                            }
                                            @if (tab.dirty) {
                                                · {{ label('Practices.Blocks_modified') }}
                                            }
                                        </button>
                                    }
                                }
                            </pui-sheet>
                        } @else {
                            <div
                                class="pui-doc-tabs"
                                cdkDropList
                                cdkDropListOrientation="horizontal"
                                [cdkDropListData]="node"
                                (cdkDropListDropped)="
                                    $event.isPointerOverContainer &&
                                        transfer(
                                            $event.previousContainer.data,
                                            $event.previousIndex,
                                            node,
                                            $event.currentIndex
                                        )
                                "
                                role="tablist"
                                [attr.aria-label]="label('Practices.Blocks_documents')"
                            >
                                @for (tab of node.tabs; track tab.id; let index = $index) {
                                    <div
                                        class="pui-doc-tab"
                                        cdkDrag
                                        (cdkDragStarted)="dragging.set(node)"
                                        (cdkDragEnded)="dragging.set(null)"
                                        [puiRevealTab]="tab.id === node.active"
                                        [attr.data-pinned]="!!tab.pinned"
                                    >
                                        <button
                                            type="button"
                                            role="tab"
                                            cdkDragHandle
                                            [puiContextMenu]="actions"
                                            [puiContextMenuData]="{ tab, index }"
                                            [title]="label(tab.title)"
                                            [attr.aria-selected]="tab.id === node.active"
                                            [attr.tabindex]="tab.id === node.active ? 0 : -1"
                                            (keydown)="key($event, node, index)"
                                            (click)="activate(node, tab.id)"
                                        >
                                            <span>{{ label(tab.title) }}</span>
                                            @if (tab.pinned) {
                                                <pui-icon
                                                    name="pin"
                                                    size="xs"
                                                    [label]="label('Practices.Blocks_pinned')"
                                                />
                                            }
                                            @if (tab.dirty) {
                                                <span [attr.title]="label('Practices.Blocks_modified')">•</span>
                                            }
                                        </button>
                                    </div>
                                }
                            </div>
                        }
                        @let activeIndex = activeTabIndex(node);
                        @if (node.tabs[activeIndex]; as tab) {
                            <button
                                type="button"
                                class="pui-doc-pin"
                                (click)="pin(node, activeIndex)"
                                [attr.aria-pressed]="!!tab.pinned"
                                [attr.aria-label]="
                                    label(tab.pinned ? 'Practices.Blocks_unpin' : 'Practices.Blocks_pin') +
                                    ' ' +
                                    label(tab.title)
                                "
                                [title]="label(tab.pinned ? 'Practices.Blocks_unpin' : 'Practices.Blocks_pin')"
                            >
                                <pui-icon name="pin" size="xs" />
                            </button>
                            @if (!tab.pinned) {
                                <button
                                    type="button"
                                    class="pui-doc-close"
                                    [disabled]="tab.dirty"
                                    [attr.aria-label]="label('Practices.Blocks_close') + ' ' + label(tab.title)"
                                    [title]="label(tab.dirty ? 'Practices.Blocks_modified' : 'Practices.Blocks_close')"
                                    (click)="close(node, activeIndex)"
                                >
                                    <pui-icon name="close" size="xs" />
                                </button>
                            }
                            <button
                                type="button"
                                [cdkMenuTriggerFor]="actions"
                                [cdkMenuTriggerData]="{ tab, index: activeIndex }"
                                [attr.aria-label]="label('Practices.Blocks_more') + ' ' + label(tab.title)"
                            >
                                <pui-icon name="more" size="s" />
                            </button>
                        }
                        <ng-template #actions let-tab="tab" let-index="index">
                            <div cdkMenu class="pui-split-menu">
                                <button cdkMenuItem (cdkMenuItemTriggered)="pin(node, index)">
                                    {{ label(tab.pinned ? 'Practices.Blocks_unpin' : 'Practices.Blocks_pin') }}
                                </button>
                                <button
                                    cdkMenuItem
                                    [cdkMenuItemDisabled]="!!tab.pinned || !!tab.dirty"
                                    (cdkMenuItemTriggered)="close(node, index)"
                                >
                                    {{ label('Practices.Blocks_close') }}
                                </button>
                                @if (!compact() && node.tabs.length > 1) {
                                    <div role="separator"></div>
                                    @for (edge of edges; track edge) {
                                        <button
                                            cdkMenuItem
                                            [cdkMenuItemDisabled]="!fits(node, edge)"
                                            (cdkMenuItemTriggered)="dock(node, index, node, edge)"
                                        >
                                            {{ label(edgeLabels[edge]) }}
                                        </button>
                                    }
                                }
                                @for (destination of stacks(); track destination.id; let number = $index) {
                                    @if (destination.id !== node.id) {
                                        <button
                                            cdkMenuItem
                                            (cdkMenuItemTriggered)="
                                                transfer(node, index, destination, destination.tabs.length)
                                            "
                                        >
                                            {{ label('Practices.Blocks_moveTo') }} {{ number + 1 }} ·
                                            {{ label(destination.tabs[0].title) }}
                                        </button>
                                    }
                                }
                                @if (layout().kind === 'split') {
                                    <button cdkMenuItem (cdkMenuItemTriggered)="join({ ...node, active: tab.id })">
                                        {{ label('Practices.Blocks_join') }}
                                    </button>
                                }
                            </div>
                        </ng-template>
                    </div>
                    @for (tab of node.tabs; track tab.id) {
                        @if (tab.id === node.active) {
                            <section
                                class="pui-doc-content"
                                tabindex="0"
                                [attr.role]="compact() ? 'region' : 'tabpanel'"
                                [attr.aria-label]="label(tab.title)"
                            >
                                <ng-container
                                    *ngTemplateOutlet="document(); context: { $implicit: tab, stack: node.id }"
                                />
                            </section>
                        }
                    } @empty {
                        <p class="pui-doc-empty" tabindex="-1">{{ label('Practices.Blocks_noDocuments') }}</p>
                    }
                    @if (!compact()) {
                        <div class="pui-doc-targets" aria-hidden="true">
                            @for (zone of zones; track zone) {
                                <div
                                    cdkDropList
                                    cdkDropListSortingDisabled
                                    [attr.data-zone]="zone"
                                    [attr.data-enabled]="canDrop(node, zone)"
                                    (cdkDropListDropped)="
                                        $event.isPointerOverContainer &&
                                            dock($event.previousContainer.data, $event.previousIndex, node, zone)
                                    "
                                ></div>
                            }
                        </div>
                    }
                </div>
            }
        </ng-template>`,
})
export class PuiWorkspaceShellComponent {
    readonly layout = model.required<WorkspaceLayout>();
    readonly activePane = model<string>();
    readonly document = contentChild.required(TemplateRef);
    readonly label = injectLabel();
    readonly core = inject(ShellCore);
    readonly dragging = signal<TabStack | null>(null);
    readonly edges = ['left', 'right', 'up', 'down'] as const;
    readonly zones = [...this.edges, 'center'] as const;
    readonly edgeLabels = {
        left: 'Practices.Blocks_splitLeft',
        right: 'Practices.Blocks_splitRight',
        up: 'Practices.Blocks_splitUp',
        down: 'Practices.Blocks_splitDown',
    } as const;
    private readonly size = inject(PuiObserveSizeDirective).size;
    private readonly host: HTMLElement = inject(ElementRef).nativeElement;
    private readonly injector = inject(Injector);
    private readonly root = this.host.ownerDocument.documentElement;
    private readonly capacity = computed(() => {
        const size = this.size();
        if (!size) return { horizontal: Infinity, vertical: Infinity };
        const rem = parseFloat(getComputedStyle(this.root).fontSize) || 16;
        return { horizontal: size.width / (14 * rem), vertical: size.height / (10 * rem) };
    });
    readonly compact = computed(
        () =>
            this.core.compact() ||
            (this.layout().kind === 'split' &&
                (span(this.layout(), 'horizontal') > this.capacity().horizontal ||
                    span(this.layout(), 'vertical') > this.capacity().vertical))
    );
    readonly limits = computed(() => {
        const limits = new Map<string, { min: number; max: number }>();
        const visit = (node: WorkspaceLayout, space: Record<PaneDirection, number>) => {
            if (node.kind === 'tabs') return;
            const axis = node.orientation;
            const min = span(node.first, axis) / space[axis];
            const max = 1 - span(node.second, axis) / space[axis];
            limits.set(node.id, { min, max });
            const ratio = Math.min(max, Math.max(min, node.ratio));
            visit(node.first, { ...space, [axis]: space[axis] * ratio });
            visit(node.second, { ...space, [axis]: space[axis] * (1 - ratio) });
        };
        visit(this.layout(), this.capacity());
        return limits;
    });
    readonly stacks = computed(() => tabStacks(this.layout()).filter((stack) => stack.tabs.length));
    readonly compactStack = computed(
        () => this.stacks().find((stack) => stack.id === this.activePane()) ?? this.stacks()[0]
    );
    private set(stack: TabStack) {
        this.layout.update((tree) => updateLayout(tree, stack.id, () => stack));
    }
    resize(id: string, ratio: number) {
        this.layout.update((tree) =>
            updateLayout(tree, id, (node) => (node.kind === 'split' ? { ...node, ratio } : node))
        );
    }
    protected activeTabIndex(stack: TabStack) {
        return stack.tabs.findIndex((tab) => tab.id === stack.active);
    }
    activate(stack: TabStack, id: string) {
        this.set({ ...stack, active: id });
        this.activePane.set(stack.id);
    }
    move(stack: TabStack, from: number, to: number) {
        this.set(moveTab(stack, from, to));
    }
    close(stack: TabStack, index: number) {
        const next = closeTab(stack, index);
        if (next === stack) return;
        const focused = this.host.ownerDocument.activeElement;
        const restoreFocus = stack.tabs[index].id === stack.active && this.host.contains(focused);
        this.layout.update((tree) => replaceStack(tree, next));
        if (!next.tabs.length) this.activePane.set(this.stacks()[0]?.id);
        if (restoreFocus) {
            afterNextRender(
                () => {
                    const target = this.host.querySelector<HTMLElement>(
                        '.pui-doc-group[data-active="true"] > .pui-doc-bar :is([role="tab"][aria-selected="true"], .pui-doc-switch)'
                    );
                    (target ?? this.host.querySelector<HTMLElement>('.pui-doc-empty'))?.focus();
                },
                { injector: this.injector }
            );
        }
    }
    transfer(source: TabStack, index: number, destination: TabStack, position: number) {
        if (source.id === destination.id) return this.move(source, index, position);
        const tab = source.tabs[index];
        if (!tab || destination.tabs.some((item) => item.id === tab.id)) return;
        const target = moveTab(
            { ...destination, active: tab.id, tabs: [...destination.tabs, tab] },
            destination.tabs.length,
            position
        );
        this.layout.update((tree) => replaceStack(replaceStack(tree, target), detach(source, index)));
        this.activePane.set(target.id);
    }
    fits(target: TabStack, edge: Edge) {
        const axis = direction(edge);
        return span(this.layout(), axis, target.id) <= this.capacity()[axis];
    }
    canDrop(target: TabStack, zone: Edge | 'center') {
        const source = this.dragging();
        if (!source) return false;
        if (zone === 'center') return source.id !== target.id;
        return (source.id !== target.id || source.tabs.length > 1) && this.fits(target, zone);
    }
    dock(source: TabStack, index: number, target: TabStack, zone: Edge | 'center') {
        if (zone === 'center') return this.transfer(source, index, target, target.tabs.length);
        const tab = source.tabs[index];
        if (!tab || (source.id === target.id && source.tabs.length < 2) || !this.fits(target, zone)) return;
        const id = crypto.randomUUID();
        const moved: TabStack = { kind: 'tabs', id, tabs: [tab], active: tab.id };
        const before = zone === 'left' || zone === 'up';
        const tree = replaceStack(this.layout(), detach(source, index));
        this.layout.set(
            updateLayout(tree, target.id, (remaining) => ({
                kind: 'split',
                id: crypto.randomUUID(),
                orientation: direction(zone),
                ratio: 0.5,
                first: before ? moved : remaining,
                second: before ? remaining : moved,
            }))
        );
        this.activePane.set(id);
    }
    join(stack: TabStack) {
        const tabs = this.stacks().flatMap((group) => group.tabs);
        this.layout.set({ ...stack, tabs: tabs.sort((left, right) => Number(!!right.pinned) - Number(!!left.pinned)) });
        this.activePane.set(stack.id);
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

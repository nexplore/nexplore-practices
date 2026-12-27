import { Component, ChangeDetectionStrategy, signal, viewChild, effect, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CdkMenuModule } from '@angular/cdk/menu';
import { PuiSplitButtonComponent } from '../desktop-menu/desktop-menu';
import { describe, expect, it, jest } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import {
    TabStack,
    WorkspaceLayout,
    tabStacks,
    moveTab,
    closeTab,
    updateLayout,
    PuiWorkspaceShellComponent,
} from './workspace-shell';
import { constrainRatio } from '../panes/panes';
import { PuiActionDirective, PuiActionRegistry } from '../actions/registry';
import { fuzzyMatch, PuiCommandPaletteComponent } from '../command-palette/command-palette';
import {
    PuiToolbarActionComponent,
    PuiToolbarComponent,
    PuiToolbarGroupComponent,
    visibleActions,
} from '../toolbar/toolbar';
import { SelectionCore } from '../range-select/range-select';
import { PuiInlineEditComponent } from '../inline-edit/inline-edit';
import { PuiNotificationCenterComponent } from '../notification-center/notification-center';
import { injectLabel } from '../labels/labels';
setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });
it('keeps room for a permanent settings menu even when the actions alone would fit', () => {
    expect(visibleActions([60, 40], 100, 32, true)).toBe(1);
    expect(visibleActions([60, 40], 132, 32, true)).toBe(2);
    expect(visibleActions([60, 40], 80, 32, true)).toBe(0);
});
@Component({
    selector: 'pui-shortcut-fixture',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiActionDirective],
    template: `<button puiAction="documents">
        {{ label('Practices.Blocks_documents') }}
    </button>`,
})
class ShortcutFixture {
    readonly label = injectLabel();
    readonly keys = signal('g d');
    private readonly registry = inject(PuiActionRegistry);
    constructor() {
        effect((cleanup) =>
            cleanup(
                this.registry.register({
                    id: 'documents',
                    shortcut: this.keys(),
                    title: 'Practices.Blocks_documents',
                    annotations: { readOnlyHint: true },
                    run: () => undefined,
                })
            )
        );
    }
}
it('registers a shortcut once and cleans it up when its input changes or host is removed', () => {
    const fixture = TestBed.createComponent(ShortcutFixture);
    const service = TestBed.inject(PuiActionRegistry);
    fixture.detectChanges();
    fixture.detectChanges();
    expect(service.shortcuts().map((item) => item.shortcut)).toEqual(['g d']);
    fixture.componentInstance.keys.set('g p');
    fixture.detectChanges();
    expect(service.shortcuts().map((item) => item.shortcut)).toEqual(['g p']);
    fixture.destroy();
    expect(service.shortcuts()).toEqual([]);
});
const stack: TabStack = {
    id: 'main',
    kind: 'tabs',
    active: 'b',
    tabs: [
        { id: 'a', title: 'A', pinned: true },
        { id: 'b', title: 'B' },
        { id: 'c', title: 'C' },
    ],
};
@Component({
    selector: 'pui-workspace-fixture',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiWorkspaceShellComponent],
    template: `<pui-workspace-shell [layout]="layout">
        <ng-template let-tab>{{ tab.title }}</ng-template>
    </pui-workspace-shell>`,
})
class WorkspaceFixture {
    readonly layout = stack;
}

describe('workspace', () => {
    it('keeps actions outside the tab list and follows the active document', () => {
        const fixture = TestBed.createComponent(WorkspaceFixture);
        fixture.detectChanges();
        const host: HTMLElement = fixture.nativeElement;
        const tabs = host.querySelectorAll<HTMLButtonElement>('[role="tab"]');
        expect(tabs).toHaveLength(3);
        expect(host.querySelector('[role="tablist"] button:not([role="tab"])')).toBeNull();
        expect(host.querySelector('[aria-pressed]')?.getAttribute('aria-pressed')).toBe('false');
        tabs[0].click();
        fixture.detectChanges();
        const panel = host.querySelector<HTMLElement>('[role="tabpanel"]');
        expect(panel?.textContent?.trim()).toBe('A');
        expect(panel?.tabIndex).toBe(0);
        expect(host.querySelector('[aria-pressed]')?.getAttribute('aria-pressed')).toBe('true');
    });
    it('preserves pin state on inactive tabs and keyboard focus across pin and close', () => {
        const fixture = TestBed.createComponent(WorkspaceFixture);
        fixture.detectChanges();
        const host: HTMLElement = fixture.nativeElement;
        const tabs = host.querySelectorAll<HTMLButtonElement>('[role="tab"]');
        expect(tabs[0].querySelector('[role="img"]')?.getAttribute('aria-label')).toBe('Pinned');
        const pin = host.querySelector<HTMLButtonElement>('button[aria-pressed]')!;
        pin.focus();
        pin.click();
        fixture.detectChanges();
        expect(document.activeElement).toBe(pin);
        expect(pin.getAttribute('aria-pressed')).toBe('true');
        tabs[2].click();
        fixture.detectChanges();
        expect(tabs[1].querySelector('[role="img"]')?.getAttribute('aria-label')).toBe('Pinned');

        const close = host.querySelector<HTMLButtonElement>('[aria-label="Close C"]')!;
        close.focus();
        close.click();
        fixture.detectChanges();
        expect(document.activeElement).toBe(tabs[0]);
        expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    });
    it('moves a modified document without allowing accidental close and collapses empty groups', () => {
        const fixture = TestBed.createComponent(PuiWorkspaceShellComponent);
        const source = { ...stack, tabs: stack.tabs.map((tab) => ({ ...tab, dirty: tab.id === 'b' })) };
        fixture.componentRef.setInput('layout', source);
        const shell = fixture.componentInstance;
        shell.close(source, 1);
        expect(shell.layout()).toBe(source);
        shell.dock(source, 1, source, 'down');
        const [first, second] = tabStacks(shell.layout());
        expect(first.active).toBe('c');
        expect(second.active).toBe('b');
        shell.core.resize('compact');
        expect(shell.compactStack()).toBe(second);
        shell.transfer(second, 0, first, 0);
        expect(shell.layout()).toEqual(source);
        expect(shell.activePane()).toBe(first.id);
    });
    it('keeps the focused document and pinned order when joining nested splits', () => {
        const fixture = TestBed.createComponent(PuiWorkspaceShellComponent);
        fixture.componentRef.setInput('layout', stack);
        const shell = fixture.componentInstance;
        shell.dock(stack, 0, stack, 'right');
        const first = tabStacks(shell.layout())[0];
        shell.dock(first, 1, first, 'down');
        const groups = tabStacks(shell.layout());
        expect(groups).toHaveLength(3);
        shell.join(groups[1]);
        expect(shell.layout()).toEqual({ ...stack, id: groups[1].id, active: 'c' });
    });
    it('keeps pinned tabs ahead and selects a neighbour when closing', () => {
        expect(closeTab(stack, 0)).toBe(stack);
        expect(closeTab(stack, 1).active).toBe('c');
        expect(moveTab(stack, 2, 0).tabs.map((tab) => tab.id)).toEqual(['a', 'c', 'b']);
    });
    it('serializes nested updates and preserves unrelated branches', () => {
        const tree: WorkspaceLayout = {
            kind: 'split',
            id: 'root',
            ratio: 0.4,
            orientation: 'vertical',
            first: stack,
            second: { ...stack, id: 'other' },
        };
        const updated = updateLayout(tree, 'main', () => closeTab(stack, 1));
        expect(JSON.parse(JSON.stringify(updated))).toEqual({ ...tree, first: closeTab(stack, 1) });
        expect(constrainRatio(1, 0.2, 0.8)).toBe(0.8);
    });
    it('renders a split and changes only its ratio on keyboard resize', () => {
        const fixture = TestBed.createComponent(PuiWorkspaceShellComponent);
        fixture.componentRef.setInput('layout', {
            kind: 'split',
            id: 'root',
            ratio: 0.5,
            orientation: 'horizontal',
            first: { ...stack, tabs: [] },
            second: { ...stack, id: 'other', tabs: [] },
        });
        fixture.detectChanges();
        fixture.nativeElement
            .querySelector('pui-pane-handle')
            .dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
        expect(fixture.componentInstance.layout()).toMatchObject({ ratio: 0.52 });
    });
});
it('matches ordered subsequences and opens with the platform chord', () => {
    expect(fuzzyMatch('Preferences', 'pfs')).toBe(true);
    expect(fuzzyMatch('Preferences', 'sfp')).toBe(false);
    const fixture = TestBed.createComponent(PuiCommandPaletteComponent);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }));
    expect(fixture.componentInstance.open()).toBe(true);
});
it('detects collisions, suppresses typing and disposes shortcuts', () => {
    const service = TestBed.inject(PuiActionRegistry);
    const entry = {
        id: 'docs',
        shortcut: 'g d',
        title: 'Docs',
        annotations: { readOnlyHint: true },
        run: jest.fn<() => void>(),
    };
    const cleanup = service.register(entry);
    expect(() => service.register(entry)).toThrow();
    expect(() => service.register({ ...entry, id: 'other', shortcut: 'g' })).toThrow();
    const input = document.createElement('input');
    document.body.append(input);
    for (const target of [input, document])
        for (const key of ['g', 'd']) target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    input.remove();
    cleanup();
    expect(entry.run).toHaveBeenCalledTimes(1);
    expect(service.shortcuts()).toHaveLength(0);
});
it('reserves the overflow trigger only when needed', () => {
    expect(visibleActions([40, 40, 40], 120, 25)).toBe(3);
    expect(visibleActions([40, 40, 40], 100, 25)).toBe(1);
    expect(visibleActions([40, 40], 96, 25, false, 16)).toBe(2);
    expect(visibleActions([40, 40], 95, 25, false, 16)).toBe(1);
    expect(visibleActions([40, 40], 80, 25, false, 16)).toBe(0);
    expect(visibleActions([40, 40], 137, 25, true, 16)).toBe(2);
});
@Component({
    selector: 'pui-toolbar-fixture',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiToolbarComponent, PuiToolbarGroupComponent, PuiToolbarActionComponent],
    template: `<pui-toolbar>
        <pui-toolbar-action label="First" />
        <pui-toolbar-group label="File">
            <pui-toolbar-action label="Disabled" disabled />
            <pui-toolbar-action label="Last" (triggered)="run()" />
        </pui-toolbar-group>
    </pui-toolbar>`,
})
class ToolbarFixture {
    readonly toolbar = viewChild.required(PuiToolbarComponent);
    readonly run = jest.fn();
}
it('keeps a single toolbar tab stop and skips disabled actions', () => {
    const fixture = TestBed.createComponent(ToolbarFixture);
    fixture.detectChanges();
    const host = fixture.nativeElement.querySelector('pui-toolbar') as HTMLElement;
    const buttons = () => Array.from(host.querySelectorAll<HTMLButtonElement>(':scope > button'));
    expect(buttons().map((button) => button.tabIndex)).toEqual([0, -1, -1]);
    buttons()[0].focus();
    buttons()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    fixture.detectChanges();
    expect(document.activeElement).toBe(buttons()[2]);
    expect(buttons().map((button) => button.tabIndex)).toEqual([-1, -1, 0]);
    fixture.componentInstance.toolbar().overflow.fit(2);
    fixture.detectChanges();
    expect(document.activeElement).toBe(buttons()[1]);
    expect(buttons().map((button) => button.tabIndex)).toEqual([-1, 0]);
    fixture.componentInstance.toolbar().overflow.fit(1);
    fixture.detectChanges();
    expect(buttons().map((button) => button.tabIndex)).toEqual([-1, 0]);
    buttons()[1].click();
    fixture.detectChanges();
    const options = document.querySelectorAll<HTMLButtonElement>('[role="group"][aria-label="File"] button');
    expect(options).toHaveLength(2);
    expect(options[0].getAttribute('aria-disabled')).toBe('true');
    options[1].click();
    expect(fixture.componentInstance.run).toHaveBeenCalledTimes(1);
});
@Component({
    selector: 'pui-split-fixture',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CdkMenuModule, PuiSplitButtonComponent],
    template: `<pui-split-button>
        <button type="button" (click)="run('save')">{{ label('Save') }}</button>
        <ng-template>
            <div cdkMenu>
                <button cdkMenuItem (cdkMenuItemTriggered)="run('export')">{{ label('Export') }}</button>
            </div>
        </ng-template>
    </pui-split-button>`,
})
class SplitFixture {
    readonly label = injectLabel();
    readonly run = jest.fn();
}
it('keeps projected primary and menu actions independent', () => {
    const fixture = TestBed.createComponent(SplitFixture);
    fixture.detectChanges();
    const [primary, more] = fixture.nativeElement.querySelectorAll('pui-split-button > button');
    primary.click();
    more.click();
    fixture.detectChanges();
    document.querySelector<HTMLButtonElement>('[role="menuitem"]')?.click();
    expect(fixture.componentInstance.run.mock.calls).toEqual([['save'], ['export']]);
});
it('extends from the original anchor and toggles one item', () => {
    const core = new SelectionCore<number>();
    const items = [1, 2, 3, 4];
    core.select(items, [], 2, false, false);
    expect(core.select(items, [], 0, true, false)).toEqual([1, 2, 3]);
    expect(core.select(items, [1, 2, 3], 1, false, true)).toEqual([1, 3]);
});
it('preserves the committed value after a failed save', async () => {
    const fixture = TestBed.createComponent(PuiInlineEditComponent);
    fixture.componentRef.setInput('save', () => Promise.reject(new Error()));
    const edit = fixture.componentInstance;
    edit.begin();
    edit.draft.set('draft');
    await edit.commit();
    expect(edit.failed()).toBe(true);
    expect(edit.value()).toBe('');
    edit.cancel(new Event('keydown'));
    expect(edit.editing()).toBe(false);
});
it('keeps dismissed toasts until the inbox is cleared', () => {
    const fixture = TestBed.createComponent(PuiNotificationCenterComponent);
    const center = fixture.componentInstance;
    const badge = () => fixture.nativeElement.querySelector('.pui-unread-count')?.textContent;
    const id = center.service.show('saved');
    center.service.dismiss(id);
    expect(center.unread()).toBe(1);
    fixture.detectChanges();
    expect(badge()).toBe('1');
    center.mark(id);
    expect(center.unread()).toBe(0);
    fixture.detectChanges();
    expect(badge()).toBeUndefined();
    center.clear();
    expect(center.groups()).toEqual([]);
});

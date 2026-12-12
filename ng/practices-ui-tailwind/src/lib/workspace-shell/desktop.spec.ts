import { Component, ChangeDetectionStrategy, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, jest } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import {
    TabStack,
    WorkspaceLayout,
    moveTab,
    closeTab,
    updateLayout,
    PuiWorkspaceShellComponent,
} from './workspace-shell';
import { constrainRatio } from '../panes/panes';
import { PuiShortcutDirective, PuiShortcutService } from '../shortcuts/shortcuts';
import { fuzzyMatch, PuiCommandPaletteComponent } from '../command-palette/command-palette';
import { visibleActions } from '../toolbar/toolbar';
import { SelectionCore } from '../range-select/range-select';
import { PuiInlineEditComponent } from '../inline-edit/inline-edit';
import { PuiNotificationCenterComponent } from '../notification-center/notification-center';
import { injectLabel } from '../labels/labels';
setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });
@Component({
    selector: 'pui-shortcut-fixture',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiShortcutDirective],
    template: `<button [puiShortcut]="keys()" shortcutLabel="Practices.Blocks_documents">{{label('Practices.Blocks_documents')}}</button>`,
})
class ShortcutFixture {
    readonly label = injectLabel();
    readonly keys = signal('g d');
}
it('registers a shortcut once and cleans it up when its input changes or host is removed', () => {
    const fixture = TestBed.createComponent(ShortcutFixture);
    const service = TestBed.inject(PuiShortcutService);
    fixture.detectChanges();
    fixture.detectChanges();
    expect(service.entries().map((item) => item.keys)).toEqual(['g d']);
    fixture.componentInstance.keys.set('g p');
    fixture.detectChanges();
    expect(service.entries().map((item) => item.keys)).toEqual(['g p']);
    fixture.destroy();
    expect(service.entries()).toEqual([]);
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
describe('workspace', () => {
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
    const service = TestBed.inject(PuiShortcutService);
    const entry = { keys: 'g d', label: 'Docs', run: jest.fn() };
    const cleanup = service.register(entry);
    expect(() => service.register(entry)).toThrow();
    const input = document.createElement('input');
    document.body.append(input);
    for (const target of [input, document])
        for (const key of ['g', 'd']) target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    input.remove();
    cleanup();
    expect(entry.run).toHaveBeenCalledTimes(1);
    expect(service.entries()).toHaveLength(0);
});
it('reserves the overflow trigger only when needed', () => {
    expect(visibleActions([40, 40, 40], 120, 25)).toBe(3);
    expect(visibleActions([40, 40, 40], 100, 25)).toBe(1);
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
    const center = TestBed.createComponent(PuiNotificationCenterComponent).componentInstance;
    const id = center.service.show('saved');
    center.service.dismiss(id);
    expect(center.unread()).toBe(1);
    center.mark(id);
    expect(center.unread()).toBe(0);
    center.clear();
    expect(center.groups()).toEqual([]);
});

import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { expect, it, jest } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { PuiCommandPaletteComponent } from '../command-palette/command-palette';
import { PuiShortcutHelpDialogComponent } from '../shortcuts/shortcuts';
import { PuiAction } from './action';
import { PuiAgentActivity, PuiAgentActivityComponent } from './activity';
import { PuiActionConfirm } from './confirmation';
import { PuiActionRegistry } from './registry';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

it('shares one visible action between the palette, help, shortcuts, toolbar and menu', () => {
    const registry = TestBed.inject(PuiActionRegistry);
    const palette = TestBed.createComponent(PuiCommandPaletteComponent).componentInstance;
    const help = TestBed.createComponent(PuiShortcutHelpDialogComponent).componentInstance;
    const show = signal(false);
    const run = jest.fn<() => void>();
    const item = {
        id: 'docs',
        title: 'Documents',
        shortcut: 'g d',
        when: show,
        run,
        annotations: { readOnlyHint: true },
    };
    const unregister = registry.register(item);
    const keys = () => ['g', 'd'].forEach((key) => document.dispatchEvent(new KeyboardEvent('keydown', { key })));
    expect(palette.results()).toEqual([]);
    keys();
    expect(run).not.toHaveBeenCalled();
    show.set(true);
    expect(palette.results()).toEqual([item]);
    expect(help.service.shortcuts()).toContain(item);
    expect(registry.forSurface('toolbar')).toContain(item);
    expect(registry.forSurface('menu')).toContain(item);
    expect(registry.forSurface('webmcp')).toEqual([]);
    keys();
    expect(run).toHaveBeenCalledTimes(1);
    palette.choose(item);
    expect(run).toHaveBeenCalledTimes(2);
    unregister();
    expect(help.service.shortcuts()).not.toContain(item);
    keys();
    expect(run).toHaveBeenCalledTimes(2);
});

it('defaults to human confirmation, queues requests and cancels on unregister', async () => {
    const registry = TestBed.inject(PuiActionRegistry);
    const confirm = TestBed.inject(PuiActionConfirm);
    const run = jest.fn<() => number>().mockReturnValue(42);
    const action = { id: 'write', title: 'Write', run };
    const remove = registry.register(action);
    const one = registry.execute(action);
    const first = confirm.pending();
    if (!first) throw new Error('Expected a confirmation');
    const two = registry.execute(action);
    expect(confirm.pending()).toBe(first);
    expect(run).not.toHaveBeenCalled();
    first.decide(true);
    await expect(one).resolves.toBe(42);
    expect(confirm.pending()).not.toBe(first);
    remove();
    await expect(two).rejects.toMatchObject({ name: 'AbortError' });
    expect(confirm.pending()).toBeUndefined();
    expect(run).toHaveBeenCalledTimes(1);
});

it('checks visibility again at the decision and gives a destructive hint precedence over readOnly', async () => {
    const registry = TestBed.inject(PuiActionRegistry);
    const when = signal(true);
    const run = jest.fn<() => void>();
    const action = {
        id: 'remove',
        title: 'Remove',
        run,
        when,
        annotations: { readOnlyHint: true, destructiveHint: true },
    };
    registry.register(action);
    const pending = registry.execute(action);
    when.set(false);
    TestBed.inject(PuiActionConfirm).pending()?.decide(true);
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
    expect(run).not.toHaveBeenCalled();
});

it('keeps payloads out of activity and visibly marks the origin', async () => {
    const registry = TestBed.inject(PuiActionRegistry);
    const activity = TestBed.inject(PuiAgentActivity);
    const item: PuiAction = {
        id: 'find',
        title: 'Find',
        surfaces: ['chat'],
        annotations: { readOnlyHint: true },
        run: () => 'private result',
    };
    registry.register(item);
    await registry.execute(item, 'agent-chat', { query: 'private input' });
    expect(activity.lastOrigin('find')).toBe('agent-chat');
    expect(JSON.stringify(activity.entries())).not.toContain('private');
    const fixture = TestBed.createComponent(PuiAgentActivityComponent);
    fixture.detectChanges();
    const entry = fixture.nativeElement.querySelector('[data-origin="agent-chat"]');
    expect(entry.getAttribute('data-agent-label')).toBe('Agent');
    expect(entry.textContent).toContain('Chat assistant');
});

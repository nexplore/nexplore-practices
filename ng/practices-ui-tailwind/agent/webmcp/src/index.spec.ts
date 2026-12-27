import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, expect, it, jest } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { z } from 'zod';
import {
    PuiAction,
    PuiActionConfirm,
    PuiActionRegistry,
    PuiAgentActivity,
    PuiWebMcpTool,
    registerWebMcpTool,
} from '@nexplore/practices-ui-tailwind';
import { providePuiWebMcp, webMcpContext } from './index';

setupZonelessTestEnv();
afterEach(() => {
    TestBed.resetTestingModule();
    Reflect.deleteProperty(document, 'modelContext');
});

function setup(enabled?: boolean | ReturnType<typeof signal<boolean>>) {
    const tools = new Map<string, PuiWebMcpTool>();
    Object.defineProperty(document, 'modelContext', {
        configurable: true,
        value: {
            registerTool(tool: PuiWebMcpTool, { signal }: { signal: AbortSignal }) {
                tools.set(tool.name, tool);
                signal.addEventListener('abort', () => tools.delete(tool.name));
            },
        },
    });
    TestBed.configureTestingModule({ providers: [providePuiWebMcp({ enabled })] });
    const registry = TestBed.inject(PuiActionRegistry);
    const when = signal(true);
    const run = jest.fn<() => string>().mockReturnValue('found');
    const action: PuiAction = {
        id: 'find',
        title: 'Find',
        surfaces: ['webmcp'],
        when,
        run,
        input: z.strictObject({ id: z.string() }),
        annotations: { readOnlyHint: true },
    };
    registry.register(action);
    TestBed.tick();
    return { registry, tools, when, run };
}
it('is off by default and tolerates unavailable browser APIs and registration failures', async () => {
    expect(webMcpContext({} as Document)).toBeUndefined();
    const { tools } = setup();
    expect(tools.size).toBe(0);
    for (const registerTool of [
        () => {
            throw new Error('duplicate');
        },
        async () => {
            throw new Error('rejected');
        },
    ]) {
        const lifetime = new AbortController();
        registerWebMcpTool({ registerTool }, {} as PuiWebMcpTool, lifetime);
        await Promise.resolve();
        expect(lifetime.signal.aborted).toBe(true);
    }
});
it('registers only visible tools, validates before logging and invalidates old handles', async () => {
    const enabled = signal(true);
    const { tools, run, when } = setup(enabled);
    const tool = tools.get('find');
    if (!tool) throw new Error('Missing search tool');
    await expect(tool.execute({})).rejects.toThrow();
    expect(run).not.toHaveBeenCalled();
    const activity = TestBed.inject(PuiAgentActivity);
    expect(activity.entries()).toHaveLength(0);
    await expect(tool.execute({ id: 'a' })).resolves.toBe('"found"');
    expect(activity.lastOrigin('find')).toBe('agent-webmcp');
    when.set(false);
    TestBed.tick();
    expect(tools.size).toBe(0);
    when.set(true);
    TestBed.tick();
    await expect(tool.execute({ id: 'a' })).rejects.toMatchObject({ name: 'AbortError' });
    expect(tools.size).toBe(1);
    enabled.set(false);
    TestBed.tick();
    expect(tools.size).toBe(0);
});
it('proposes before any write, waits for a human decision and supports client abort', async () => {
    const { registry, tools } = setup(true);
    const confirm = TestBed.inject(PuiActionConfirm);
    const commit = jest.fn<NonNullable<PuiAction['commit']>>().mockResolvedValue([{ id: '1', status: 'applied' }]);
    registry.register({
        id: 'publish',
        title: 'Publish',
        surfaces: ['webmcp'],
        annotations: { consequentialHint: true },
        run: () => ({
            version: 1,
            summary: 'Publish',
            rows: [{ id: '1', kind: 'add', name: 'Book', changes: [{ kind: 'add', text: 'Book' }] }],
        }),
        commit,
    });
    TestBed.tick();
    const tool = tools.get('publish');
    if (!tool) throw new Error('Missing publication tool');
    const stop = new AbortController();
    const cancelled = tool.execute({}, { signal: stop.signal });
    await Promise.resolve();
    expect(confirm.pending()?.origin).toBe('agent-webmcp');
    stop.abort();
    await expect(cancelled).rejects.toMatchObject({ name: 'AbortError' });
    expect(commit).not.toHaveBeenCalled();
    const completed = tool.execute({});
    await Promise.resolve();
    const item = confirm.pending();
    if (!item?.batch) throw new Error('Missing proposal');
    expect(item.proposal?.version).toBe(1);
    item.decide(true);
    expect(commit).not.toHaveBeenCalled();
    await item.batch.approve();
    item.decide(true);
    await expect(completed).resolves.toContain('applied');
    expect(commit).toHaveBeenCalledTimes(1);
});

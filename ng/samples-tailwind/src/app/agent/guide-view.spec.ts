import { reflectComponentType, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { providePracticesTailwind } from '@nexplore/practices-ui-tailwind';
import { PuiMcpAppBridge } from '@nexplore/practices-ui-tailwind/mcp-app';
import { GuideView } from './guide-view';
import { toolRoutes } from './generated/tool-routes';
import { GuideResult, searchComponents } from './guide.tool';
import { listInventory, proposePublication } from './inventory.tool';
import { guidance } from '../guide/guidance';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

const lookup = (query: string) =>
    searchComponents.run({ query }, { origin: 'agent-mcp', signal: new AbortController().signal });

it('routes every tool to its own standalone component through the original loader', async () => {
    for (const tool of [searchComponents, listInventory, proposePublication]) {
        const route = toolRoutes.find(({ path }) => path === tool.name);
        expect(route?.loadComponent).toBe(tool.view);
        expect(reflectComponentType<unknown>(await tool.view())?.isStandalone).toBe(true);
    }
});

it('renders the guide advice and public API, treating example markup as text', async () => {
    const result: GuideResult = await lookup('Buttons');
    result.items[0].api = [
        {
            symbol: 'PuiButtonDirective',
            selector: 'button[puiButton]',
            hostClass: 'pui-button',
            variants: ["data-variant='primary'"],
            tokens: ['--button-fill'],
            entryPoint: '@nexplore/practices-ui-tailwind',
            inputs: [{ name: 'busy', required: false, type: 'boolean' }],
            outputs: [],
            slots: [],
            example: { story: 'Example', template: '<button puiButton>Save</button>' },
        },
    ];
    const toolResult = signal<{ structuredContent: unknown }>({ structuredContent: result });
    const toolInput = signal({ query: 'Buttons' });
    TestBed.configureTestingModule({
        providers: [providePracticesTailwind(), { provide: PuiMcpAppBridge, useValue: { toolInput, toolResult } }],
    });
    const view = await searchComponents.view();
    expect(view).toBe(GuideView);
    const fixture = TestBed.createComponent(view);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain(guidance.Buttons.use);
    expect(host.textContent).toContain('button[puiButton]');
    const tabs = host.querySelectorAll<HTMLButtonElement>('[role=tab]');
    expect(Array.from(tabs, (tab) => tab.textContent?.trim())).toEqual(['Usage', 'API', 'Code', 'Styles']);
    tabs[1].click();
    await fixture.whenStable();
    expect(host.textContent).toContain('busy');
    expect(tabs[1].getAttribute('aria-controls')).toBe(host.querySelector('[role=tabpanel]')?.id);
    tabs[2].click();
    await fixture.whenStable();
    expect(host.querySelector('.story pre')?.textContent).toContain('<button puiButton>Save</button>');
    expect(host.querySelector('button[puiButton]')).toBeNull();
    toolResult.set({ structuredContent: { ...result, section: 'styles' } });
    await fixture.whenStable();
    expect(host.querySelector('.styles')?.textContent).toContain('--button-fill');
    toolResult.set({ structuredContent: { ...result, section: 'code' } });
    await fixture.whenStable();
    expect(host.querySelector('.story')?.textContent).toContain('<button puiButton>');
    const demo = '<button puiButton>Live example</button>';
    toolResult.set({ structuredContent: { ...result, section: 'code', items: [{ ...result.items[0], demo }] } });
    await fixture.whenStable();
    expect(host.querySelector('.demo pre')?.textContent).toBe(demo);
    expect(host.querySelector('button[puiButton]')).toBeNull();
    toolResult.set({ structuredContent: await lookup('How do I install this library?') });
    await fixture.whenStable();
    expect(host.querySelector('.library')?.textContent).toContain('ng add @nexplore/practices-ui-tailwind');
    expect(host.querySelector('.library')?.textContent).toContain('@angular/core');
    expect(host.querySelector('.library')?.textContent).not.toContain('No matching components');
    toolResult.set({
        structuredContent: {
            total: 0,
            items: [],
            reference: {
                name: 'PuiChatModel',
                kind: 'interface',
                entryPoint: '@nexplore/practices-ui-tailwind',
                properties: ['id'],
                signatures: ['stream(request: PuiChatRequest): AsyncIterable<PuiChatEvent>'],
            },
        },
    });
    await fixture.whenStable();
    expect(host.querySelector('.reference pre')?.textContent).toContain('import type { PuiChatModel }');
    expect(host.querySelector('.reference .symbol')?.textContent).toContain('AsyncIterable<PuiChatEvent>');
    expect(host.querySelector('.chips')?.textContent).toContain('id');
    toolResult.set({ structuredContent: await lookup('Select vs Combobox') });
    await fixture.whenStable();
    expect(host.querySelectorAll('details.entry[open]')).toHaveLength(2);
    expect(host.textContent).toContain(guidance.Select.avoid);
    expect(host.textContent).toContain(guidance.Combobox.use);
    toolResult.set({ structuredContent: await lookup('xyz-nothing-here') });
    await fixture.whenStable();
    expect(host.querySelector('[role=status]')?.textContent).toContain('No matching components');
    toolInput.set({ query: '' });
    await fixture.whenStable();
    expect(host.querySelector('[role=alert]')).not.toBeNull();
    expect(fixture.componentInstance.tool.value()).toBeUndefined();
    toolInput.set({ query: 'Buttons' });
    toolResult.set({ structuredContent: { items: [{ name: 'Not valid' }] } });
    await fixture.whenStable();
    expect(host.querySelector('[role=alert]')).not.toBeNull();
});

it('bounds broad queries and checks cancellation and the typed input schema', async () => {
    const matches = await lookup('form controls');
    expect(matches.total).toBeGreaterThan(6);
    expect(matches.items).toHaveLength(6);
    expect(searchComponents.input.safeParse({ query: 'a'.repeat(241) }).success).toBe(false);
    expect(searchComponents.input.safeParse({ query: 'Buttons', path: 'another' }).success).toBe(false);
    const stop = new AbortController();
    stop.abort();
    await expect(
        searchComponents.run({ query: 'Combobox' }, { origin: 'agent-mcp', signal: stop.signal })
    ).rejects.toMatchObject({ name: 'AbortError' });
});

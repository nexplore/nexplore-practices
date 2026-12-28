import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { providePracticesTailwind, PuiChatController, puiChatActions } from '@nexplore/practices-ui-tailwind';
import { PuiFakeChatTools, PuiScriptedChatModel } from '@nexplore/practices-ui-tailwind/chat-testing';
import { AgentActions } from './agent-actions';
import { proposePublication } from './inventory.tool';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

it('keeps the inventory tools available in chat while the same page offers toolbar and browser actions', async () => {
    TestBed.configureTestingModule({ providers: [providePracticesTailwind(), provideRouter([])] });
    const fixture = TestBed.createComponent(AgentActions);
    await fixture.whenStable();
    const registry = fixture.componentInstance.registry;
    const names = ['inventory_list', 'inventory_publish'];
    const server = new PuiFakeChatTools(
        names.map((name) => ({
            name,
            inputSchema: {},
            description: name,
            execute: async () => ({ data: 'Demo' }),
        }))
    );
    const chat = new PuiChatController({
        model: new PuiScriptedChatModel(() => []),
        sources: [server, puiChatActions(registry)],
    });
    expect(registry.forSurface('webmcp').map((action) => action.id)).toEqual(names);
    expect(fixture.componentInstance.toolbar().map((action) => action.id)).toEqual(names);
    expect(chat.conflicts()).toEqual([]);
    expect(chat.tools()).toEqual(server.tools());
    fixture.destroy();
    expect(chat.tools()).toEqual(server.tools());
});

it('submits a filter by keyboard, labels the result and clears stale matches and errors on edit', async () => {
    TestBed.configureTestingModule({ providers: [providePracticesTailwind(), provideRouter([])] });
    const fixture = TestBed.createComponent(AgentActions);
    await fixture.whenStable();
    const host: HTMLElement = fixture.nativeElement;
    const filter = host.querySelector<HTMLInputElement>('input[type=search]');
    if (!filter) throw new Error('Expected a search field');
    const enter = async (text: string) => {
        filter.value = text;
        filter.dispatchEvent(new Event('input', { bubbles: true }));
        await fixture.whenStable();
    };
    await enter('Ink');
    const submit = new Event('submit', { cancelable: true });
    host.querySelector('form')?.dispatchEvent(submit);
    expect(submit.defaultPrevented).toBe(true);
    await fixture.whenStable();
    expect(host.querySelector('.matches h3')?.textContent).toContain('1 matching product');
    expect(host.querySelector('.matches bdi')?.textContent).toBe('Ink');
    expect(host.querySelectorAll('.matches li')).toHaveLength(1);
    await enter('Missing');
    expect(host.querySelector('.matches')).toBeNull();
    const page = fixture.componentInstance;
    const review = page.menuEntries().find((item) => item.id === proposePublication.name);
    if (!review) throw new Error('Expected the proposal action');
    await expect(page.registry.execute(review, 'user', review.defaultInput?.())).rejects.toThrow(
        'No matching products'
    );
    await fixture.whenStable();
    expect(host.querySelector('[role=alert]')?.textContent).toContain('Clear the filter');
    expect(host.querySelector('.matches')).toBeNull();
    const reset = host.querySelector<HTMLButtonElement>('.inventory > button');
    expect(reset?.textContent?.trim()).toBe('Show all products');
    reset?.click();
    await fixture.whenStable();
    expect(filter.value).toBe('');
    expect(host.querySelector('[role=alert]')).toBeNull();
    expect(host.querySelectorAll('.matches li')).toHaveLength(24);
    expect(host.querySelector('details.browser')?.hasAttribute('open')).toBe(false);
    expect(host.querySelector('.inventory > button')).toBeNull();
});

import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter, Router } from '@angular/router';
import { expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import {
    PuiActionRegistry,
    PuiAgentActivity,
    PuiChatController,
    puiChatActions,
} from '@nexplore/practices-ui-tailwind';
import { PuiFakeChatTools, PuiScriptedChatModel } from '@nexplore/practices-ui-tailwind/chat-testing';
import { searchComponents } from '../agent/guide.tool';
import { Appearance } from '../appearance';
import { GuideSession } from '../guide/guide-session';
import { catalog } from '../guide/features';
import { guidance } from '../guide/guidance';
import { bookmarkTargets, exactFeature, searchGuide } from '../guide/catalog-search';
import { ChatLayout } from './chat-layout';
import { GuideActions, guideSummary } from './guide-actions';
import { GuideSearchModel } from './guide-search-model';
import {
    answeredWithoutGuide,
    exampleLinks,
    guideAssistant,
    recentExample,
    guideStarters,
    guideTools,
    LocalGuideIndex,
    LocalGuideView,
    matchingCollection,
    suggestionsFor,
} from './guide-tools';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

const step = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
function setup() {
    const mode = signal('Dark');
    const origin = signal('user');
    TestBed.configureTestingModule({
        providers: [
            GuideActions,
            provideRouter([
                { path: '', children: [] },
                { path: 'buttons', children: [] },
                { path: 'combobox', children: [] },
                { path: 'form-elements', children: [] },
            ]),
            {
                provide: Appearance,
                useValue: {
                    theme: signal('Classic'),
                    mode,
                    modeOrigin: origin,
                    setMode: (value: string, source: string) => {
                        mode.set(value);
                        origin.set(source);
                    },
                },
            },
            { provide: ChatLayout, useValue: { page: signal(false), maximized: signal(false) } },
        ],
    });
    const guide = TestBed.inject(GuideActions);
    const activity = TestBed.inject(PuiAgentActivity);
    const registry = TestBed.inject(PuiActionRegistry);
    const tools = guideTools(new PuiFakeChatTools(), activity);
    const chat = new PuiChatController({ model: new GuideSearchModel(), sources: [tools, puiChatActions(registry)] });
    return { guide, registry, chat, session: TestBed.inject(GuideSession), router: TestBed.inject(Router), activity };
}

it('suggests a meaningful comparison and the exact bookmark on every live example', () => {
    expect(suggestionsFor()).toBe(guideStarters);
    for (const item of catalog) {
        const [page, compare, save] = suggestionsFor(item);
        expect(page.description).toBe(item.name);
        expect(searchGuide(compare.prompt.text).map((feature) => feature.name)).toEqual([
            item.name,
            guidance[item.name].related[0],
        ]);
        expect(bookmarkTargets(save.prompt.text.replace(/^Save /, ''))).toEqual([item]);
        expect(suggestionsFor(item, true).some((s) => s.label === save.label)).toBe(false);
    }
});

it('presents only guide tools and never mixes in actions from other host surfaces', async () => {
    const { chat, registry } = setup();
    registry.register({ id: 'unrelated', title: 'Other', surfaces: ['palette', 'mcp'], run: () => true });
    expect(
        chat
            .tools()
            .map((tool) => tool.name)
            .sort()
    ).toEqual(['current_page', 'open_example', 'save_components', 'search_components', 'set_color_mode']);
    expect(registry.forSurface('palette').map((tool) => tool.id)).toEqual(['unrelated']);
    await chat.send(guideStarters[0].prompt);
    expect(chat.messages()[1].parts[0]).toMatchObject({
        name: 'search_components',
        state: 'complete',
        result: { data: { total: 2, items: [{ name: 'Select' }, { name: 'Combobox' }] } },
    });
    const call = chat.messages()[1].parts[0];
    if (call.type !== 'tool-call') throw new Error('Missing guide call');
    expect(call.result?.view).toBeInstanceOf(LocalGuideView);
    expect(exampleLinks(call.result?.data)).toEqual([exactFeature('Select'), exactFeature('Combobox')]);
});

it('describes the actual route and preferences without reading query strings or private notes', async () => {
    const { guide, router, session, chat } = setup();
    session.notes.set({ Combobox: 'private annotation' });
    session.query.set('private filter');
    await router.navigateByUrl('/combobox?private=secret');
    await chat.send(guideStarters[1].prompt);
    const answer = chat.messages()[1].parts[0];
    expect(answer).toMatchObject({
        name: 'current_page',
        state: 'complete',
        result: { data: { page: 'Combobox', theme: 'Classic', colorMode: 'Dark' } },
    });
    expect(JSON.stringify(answer)).not.toMatch(/secret|private/);
    await router.navigateByUrl('/form-elements');
    expect(guide.describePage().page).toBe('Signal Forms');
    expect(answer).toMatchObject({ result: { data: { page: 'Combobox' } } });
});

it('continues from a bounded tool result to the same full collection in the app', async () => {
    const { chat, guide, session } = setup();
    await chat.send('form controls');
    const call = chat.messages()[1].parts[0];
    if (call.type !== 'tool-call') throw new Error('Expected guide lookup');
    const group = matchingCollection(call.result?.data);
    expect(group).toEqual({
        name: 'Form controls',
        total: catalog.filter((item) => item.group === 'Form controls').length,
    });
    expect(matchingCollection({ items: [{ name: 'Combobox' }], total: group?.total })).toBeUndefined();
    session.query.set('old filter');
    await guide.showCollection('Form controls');
    expect(session.group()).toBe('Form controls');
    expect(session.query()).toBe('');
    await guide.showCollection('unsupported');
    expect(session.group()).toBe('Form controls');
});

it('reviews the guide collection, writes just checked bookmarks to the shared session and preserves their origin', async () => {
    const { chat, guide, session, activity } = setup();
    const turn = chat.send(guideStarters[2].prompt);
    await step();
    const [pending] = chat.pendingApprovals();
    expect(pending.name).toBe('save_components');
    const batch = pending.batch;
    if (!batch) throw new Error('Expected a review');
    expect(batch.proposal.rows.length).toBeGreaterThan(10);
    expect(guide.saved()).toEqual([]);
    for (const row of batch.proposal.rows) batch.batch.include(row.id, row.id === 'Combobox');
    chat.respond({ id: pending.id, approved: true });
    expect(guide.saved()).toEqual([]);
    await batch.approve();
    chat.respond({ id: pending.id, approved: true });
    await turn;
    const item = exactFeature('Combobox');
    if (!item) throw new Error('Missing Combobox');
    expect(guide.saved()).toEqual([item]);
    expect(session.savedOrigins().get(item)).toBe('agent-chat');
    expect(activity.lastOrigin('save_components')).toBe('agent-chat');
    chat.clearHistory();
    await guide.showCollection('Saved');
    expect(session.group()).toBe('Saved');
    expect(guide.saved()).toEqual([item]);
    session.toggle(item);
    expect(guide.saved()).toEqual([]);
});

it('does not save on cancel or allow the action to commit unreviewed, duplicate or unrelated names', async () => {
    const { chat, registry, session } = setup();
    const turn = chat.send('Save Buttons and Tabs');
    await step();
    const [pending] = chat.pendingApprovals();
    chat.respond({ id: pending.id, approved: false });
    await turn;
    expect(chat.messages()[1].parts[0]).toMatchObject({ state: 'declined' });
    const action = registry.forSurface('chat').find((action) => action.id === 'save_components');
    if (!action?.commit) throw new Error('Missing save action');
    for (const ids of [[], ['Buttons', 'Buttons'], ['Combobox'], ['Buttons', 'Tabs', 'Signal Forms']]) {
        await expect(
            action.commit({ query: 'Buttons and Tabs' }, ids, {
                signal: new AbortController().signal,
                origin: 'agent-chat',
            })
        ).rejects.toThrow();
    }
    expect(session.saved()).toEqual([]);
});

it('requires explicit confirmation before navigating and accepts only authored examples', async () => {
    const { chat, router } = setup();
    for (const approved of [false, true]) {
        const turn = chat.send('Open Signal Forms');
        await step();
        expect(router.url).toBe('/');
        chat.respond({ id: chat.pendingApprovals()[0].id, approved });
        await turn;
        expect(router.url).toBe(approved ? '/form-elements' : '/');
    }
    await chat.send('Open https://example.org');
    expect(chat.pendingApprovals()).toEqual([]);
    expect(chat.messages().at(-1)?.parts[0]).toMatchObject({ state: 'error' });
    expect(router.url).toBe('/form-elements');
    expect(guideSummary('open_example', { name: 'PuiComboboxComponent' })?.title).toBe('Open Combobox');
    expect(guideSummary('open_example', { name: 'Buttons', other: true })).toBeUndefined();
    expect(guideSummary('open_example', { name: '/../buttons' })).toBeUndefined();
    expect(guideSummary('unknown', {})).toBeUndefined();
});

it('previews a real preference change and treats either decision as final for that turn', async () => {
    const { guide, registry } = setup();
    const appearance = TestBed.inject(Appearance);
    const model = new PuiScriptedChatModel(() => [
        { type: 'tool-call', name: 'set_color_mode', input: { mode: 'light' }, callId: 'mode' },
    ]);
    const chat = new PuiChatController({ model: guideAssistant(model), sources: [puiChatActions(registry)] });
    for (const approved of [false, true]) {
        const turn = chat.send('Switch to light mode');
        await step();
        const [pending] = chat.pendingApprovals();
        expect(pending.name).toBe('set_color_mode');
        expect(guide.describePage().colorMode).toBe('Dark');
        chat.respond({ id: pending.id, approved });
        await turn;
        expect(guide.describePage().colorMode).toBe(approved ? 'Light' : 'Dark');
        expect(appearance.modeOrigin()).toBe(approved ? 'agent-chat' : 'user');
        expect(chat.messages().at(-1)?.parts).toMatchObject([{ state: approved ? 'complete' : 'declined' }]);
    }
    expect(model.requests).toHaveLength(2);
    expect(guideSummary('set_color_mode', { mode: 'system' })?.approveLabel).toBe('Switch mode');
    expect(guideSummary('set_color_mode', { mode: 'unknown' })).toBeUndefined();
});

it('lets a model explain a successful read and stops after a tool error', async () => {
    setup();
    const model = new PuiScriptedChatModel((_, index) =>
        index === 1
            ? [{ type: 'text', text: 'An example.' }]
            : [
                  {
                      type: 'tool-call',
                      name: 'search_components',
                      callId: 'search',
                      input: { query: index === 0 ? 'Combobox' : '' },
                  },
              ]
    );
    const chat = new PuiChatController({
        model: guideAssistant(model),
        sources: [guideTools(new PuiFakeChatTools(), new PuiAgentActivity())],
    });
    await chat.send('Combobox');
    expect(model.requests[1].messages.at(-1)).toMatchObject({ role: 'tool', trust: 'untrusted-data', isError: false });
    await chat.send('Another');
    expect(model.requests).toHaveLength(3);
    expect(chat.messages().at(-1)?.parts).toMatchObject([{ state: 'error' }]);
});

it('uses the active entry or one unambiguous previous result for follow-up questions', async () => {
    const { guide, router, activity } = setup();
    const subject = () => guide.current() ?? recentExample(chat.messages());
    const chat: PuiChatController = new PuiChatController({
        model: new GuideSearchModel(),
        sources: [guideTools(new PuiFakeChatTools(), activity, { subject })],
    });
    await chat.send('Select vs Combobox');
    expect(subject()).toBeUndefined();
    await chat.send('Buttons');
    expect(subject()?.name).toBe('Buttons');
    await chat.send('Show its CSS tokens');
    expect(chat.messages().at(-1)?.parts[0]).toMatchObject({ result: { data: { items: [{ name: 'Buttons' }] } } });
    await router.navigateByUrl('/combobox');
    await chat.send('What inputs does this component have?');
    expect(chat.messages().at(-1)?.parts[0]).toMatchObject({ result: { data: { items: [{ name: 'Combobox' }] } } });
    await chat.send('Unknownname');
    expect(recentExample(chat.messages())).toBeUndefined();
});

it('opens the requested section and shows exact setup steps without generating replacement commands', async () => {
    const model = new PuiScriptedChatModel(() => [
        { type: 'tool-call', name: 'search_components', callId: 'lookup', input: { query: 'Combobox' } },
    ]);
    const question = 'How do I add the combobox?';
    const source = guideTools(new PuiFakeChatTools(), new PuiAgentActivity(), { question: () => question });
    expect(Object.keys(source.tools()[0].inputSchema['properties'] as object)).toEqual(['query']);
    const chat = new PuiChatController({ model: guideAssistant(model), sources: [source] });
    await chat.send(question);
    expect(model.requests).toHaveLength(1);
    expect(chat.messages().at(-1)?.parts[0]).toMatchObject({
        state: 'complete',
        result: { view: { content: { section: 'code' } } },
    });
});

it('shows the authored comparison without a second, potentially contradictory recommendation', async () => {
    const model = new PuiScriptedChatModel(() => [
        { type: 'tool-call', name: 'search_components', callId: 'compare', input: { query: 'Select vs Combobox' } },
    ]);
    const chat = new PuiChatController({
        model: guideAssistant(model),
        sources: [guideTools(new PuiFakeChatTools(), new PuiAgentActivity())],
    });
    await chat.send('Compare Select and Combobox.');
    expect(model.requests).toHaveLength(1);
    expect(chat.messages().at(-1)?.parts).toMatchObject([
        {
            state: 'complete',
            result: {
                view: {
                    content: {
                        items: [
                            { name: 'Select', avoid: guidance.Select.avoid },
                            { name: 'Combobox', avoid: guidance.Combobox.avoid },
                        ],
                    },
                },
            },
        },
    ]);
});

it('uses one lazily loaded public index for the app without the MCP server', async () => {
    const requests: string[] = [];
    const index = new LocalGuideIndex('https://example.org/guide/', async (url, init) => {
        expect(init.credentials).toBe('omit');
        expect(init.mode).toBe('same-origin');
        requests.push(url.pathname);
        return {
            ok: true,
            json: async () => ({
                components: [],
                references: [
                    {
                        name: 'PuiChatModel',
                        entryPoint: '@nexplore/practices-ui-tailwind',
                        kind: 'interface',
                        properties: ['id'],
                        signatures: [],
                    },
                ],
                demos: { '/combobox': '<pui-combobox />' },
            }),
        };
    });
    const [tool] = guideTools(new PuiFakeChatTools(), new PuiAgentActivity(), { index }).tools();
    expect(requests).toEqual([]);
    const { signal } = new AbortController();
    const api = await tool.execute({ query: 'PuiChatModel' }, signal);
    expect(api.data).toMatchObject({ name: 'PuiChatModel', properties: ['id'] });
    const result = await tool.execute({ query: 'Combobox' }, signal);
    expect(result.view).toMatchObject({ content: { items: [{ name: 'Combobox', demo: '<pui-combobox />' }] } });
    expect(requests).toEqual(['/guide/assets/guide/components.json']);
});

it('does not cache a cancelled or malformed guide request', async () => {
    let attempts = 0;
    const controller = new AbortController();
    const index = new LocalGuideIndex('https://example.org/', async () => {
        attempts++;
        if (attempts === 1) controller.abort();
        if (attempts === 2) return { ok: true, json: async () => ({}) };
        return {
            ok: true,
            json: async () => ({
                components: attempts === 3 ? [{ name: 'buttons', declarations: [{ symbol: 42 }] }] : [],
                references: [],
                demos: {},
            }),
        };
    });
    await expect(index.load(controller.signal)).rejects.toThrow();
    const { signal } = new AbortController();
    await expect(index.load(signal)).rejects.toThrow('Invalid guide index');
    await expect(index.load(signal)).rejects.toThrow('Invalid guide index');
    await expect(index.load(signal)).resolves.toMatchObject({ declarations: new Map() });
    expect(attempts).toBe(4);
});

it('projects only the public fields of a declaration, bindings and story before indexing it', async () => {
    const declaration = {
        symbol: 'PuiButtonDirective',
        selector: 'button[puiButton]',
        entryPoint: '@nexplore/practices-ui-tailwind',
        hostClass: 'pui-button',
        variants: [],
        tokens: [],
        slots: [],
        inputs: [{ name: 'busy', type: 'boolean', required: false, property: 'implementation' }],
        outputs: [{ name: 'click', type: 'void', hostDirective: 'implementation' }],
        examples: [{ story: 'Basic', template: '<button puiButton>Save</button>', source: 'implementation' }],
        addComponent: 'untrusted',
        source: 'implementation',
    };
    const index = new LocalGuideIndex('https://example.org/', async () => ({
        ok: true,
        json: async () => ({
            components: [{ name: 'button', declarations: [declaration] }],
            references: [],
            demos: {},
        }),
    }));
    const registry = await index.load(new AbortController().signal);
    const part = registry.declarations.get(declaration.symbol);
    expect(part?.addComponent).toBe('ng g @nexplore/practices-ui-tailwind:add-component --names button');
    expect(part?.inputs).toEqual([{ name: 'busy', type: 'boolean', required: false }]);
    expect(part?.outputs).toEqual([{ name: 'click', type: 'void' }]);
    expect(part?.example).toEqual({ story: 'Basic', template: '<button puiButton>Save</button>' });
    expect(part).not.toHaveProperty('source');
});

it('checks the embedded output and gives the model limited facts without the presentation', async () => {
    const signal = new AbortController().signal;
    const data = await searchComponents.run({ query: 'Combobox' }, { signal, origin: 'agent-mcp' });
    const view = { html: 'presentation only' };
    const source = new PuiFakeChatTools();
    const activity = new PuiAgentActivity();
    const [tool] = guideTools(source, activity).tools();
    const read = {
        name: 'search_components',
        description: 'Guide',
        inputSchema: {},
        annotations: { readOnlyHint: true },
    };
    source.replace([{ ...read, execute: async () => ({ data, view }) }]);
    const answer = await tool.execute({ query: 'Combobox' }, signal);
    expect(answer.view).toBe(view);
    expect(answer.data).toMatchObject({ total: 1, items: [{ name: 'Combobox' }] });
    expect(JSON.stringify(answer.data)).not.toContain('presentation only');
    expect(await tool.execute({ query: 'Buttons' }, signal)).toMatchObject({ isError: true });
    expect(await tool.execute({ query: 'Combobox', extra: 1 }, signal)).toMatchObject({ isError: true });
    source.replace([{ ...read, execute: async () => ({ data: { items: [] } }) }]);
    expect(await tool.execute({ query: 'Combobox' }, signal)).toMatchObject({ isError: true });
    source.replace([{ ...read, annotations: { readOnlyHint: false }, execute: async () => ({ data }) }]);
    expect(await tool.execute({ query: 'Combobox' }, signal)).toMatchObject({ isError: true });
    expect(source.calls).toHaveLength(3);
    expect(
        exampleLinks({ items: [{ name: 'https://example.org' }, { name: 'Buttons', route: '/elsewhere' }] })
    ).toEqual([exactFeature('Buttons')]);
});

it('checks an unverified reply without passing the claim into the search or exposing writes', async () => {
    const model = new PuiScriptedChatModel((_, index) => {
        if (!index) return [{ type: 'text', text: 'I looked up Select.' }];
        if (index === 1)
            return [{ type: 'tool-call', name: 'search_components', callId: 'check', input: { query: 'Select' } }];
        return [{ type: 'text', text: 'Here is Select.' }];
    }, 'local');
    const source = guideTools(new PuiFakeChatTools(), new PuiAgentActivity());
    const chat = new PuiChatController({
        model,
        sources: [
            source,
            new PuiFakeChatTools([
                { name: 'save_components', description: 'Save', inputSchema: {}, execute: async () => ({ data: {} }) },
            ]),
        ],
    });
    await chat.send('What is Select?');
    expect(answeredWithoutGuide(chat.messages()[1])).toBe(true);
    expect(answeredWithoutGuide(chat.messages()[0])).toBe(false);
    expect(answeredWithoutGuide(undefined)).toBe(false);
    await chat.send({ text: 'Find Select', allowedTools: ['search_components'] });
    expect(model.requests[1].messages).toEqual([{ role: 'user', parts: [{ type: 'text', text: 'Find Select' }] }]);
    expect(model.requests[1].tools.map((t) => t.name)).toEqual(['search_components']);
    expect(answeredWithoutGuide(chat.messages()[1])).toBe(true);
    expect(answeredWithoutGuide(chat.messages()[3])).toBe(false);
});

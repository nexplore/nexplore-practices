import { expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { PuiChatController } from '@nexplore/practices-ui-tailwind';
import { PuiFakeChatTools, PuiScriptedChatModel } from '@nexplore/practices-ui-tailwind/chat-testing';
import { listInventory, proposePublication } from '../agent/inventory.tool';
import { answeredWithoutLookup, checkStock, inventorySummary, inventoryTools } from './inventory';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

it('lets a reader check an unverified reply without passing the claim back to the model or offering publication', async () => {
    const model = new PuiScriptedChatModel((_, index) => {
        if (index === 0) return [{ type: 'text', text: 'Ink is available.' }];
        if (index === 1)
            return [{ type: 'tool-call', callId: 'check', name: listInventory.name, input: { query: '' } }];
        return [{ type: 'text', text: 'Here is the stock list.' }];
    }, 'local');
    const source = new PuiFakeChatTools(
        [listInventory, proposePublication].map(({ name, description }) => ({
            name,
            description,
            inputSchema: {},
            annotations: { readOnlyHint: name === listInventory.name },
            execute: async () => ({ data: {} }),
        }))
    );
    const chat = new PuiChatController({ model, sources: [source] });
    await chat.send('Is there any ink?');
    expect(answeredWithoutLookup(chat.messages()[1])).toBe(true);
    expect(source.calls).toHaveLength(0);
    await chat.send(checkStock.prompt);
    expect(model.requests[1].messages).toEqual([
        { role: 'user', parts: [{ type: 'text', text: checkStock.prompt.text }] },
    ]);
    expect(model.requests[1].tools.map((tool) => tool.name)).toEqual([listInventory.name]);
    expect(source.calls.map((call) => call.name)).toEqual([listInventory.name]);
    expect(answeredWithoutLookup(chat.messages()[1])).toBe(true);
    expect(answeredWithoutLookup(chat.messages()[3])).toBe(false);
});

it('distinguishes a model-only answer from a tool result even if the text claims a stock check', () => {
    const text = { type: 'text', text: 'I checked stock.' } as const;
    const message = { id: 'answer', role: 'assistant', modelId: 'lfm', parts: [text] } as const;
    expect(answeredWithoutLookup(message)).toBe(true);
    expect(answeredWithoutLookup(undefined)).toBe(false);
    expect(answeredWithoutLookup({ ...message, modelId: 'scripted' })).toBe(false);
    expect(answeredWithoutLookup({ ...message, role: 'user' })).toBe(false);
    expect(answeredWithoutLookup({ ...message, parts: [] })).toBe(false);
    expect(
        answeredWithoutLookup({
            ...message,
            parts: [{ type: 'tool-call', name: 'inventory_list', input: {}, callId: 'stock', state: 'complete' }, text],
        })
    ).toBe(false);
});

it('distinguishes an unknown product from a stock level of zero and avoids a competing row count', async () => {
    const signal = new AbortController().signal;
    const source = new PuiFakeChatTools([
        {
            name: listInventory.name,
            description: listInventory.description,
            inputSchema: {},
            execute: async ({ query }) => ({
                data: await listInventory.run({ query: String(query) }, { origin: 'agent-mcp', signal }),
            }),
        },
    ]);
    const [stock] = inventoryTools(source).tools();
    const lookup = async (query: string) => (await stock.execute({ query }, signal)).data;
    expect(await lookup('notebooks')).toEqual({ product: 'Notebook', unitsInStock: 8, publicationStatus: 'Draft' });
    expect(await lookup('erasers')).toEqual({ product: 'Eraser', unitsInStock: 0, publicationStatus: 'Draft' });
    expect(await lookup('missing')).toEqual({ products: [] });
});

it('distinguishes product count from units and gives the embedded view the untouched inventory', async () => {
    const signal = new AbortController().signal;
    const data = await listInventory.run({ query: 'Pencil' }, { origin: 'agent-mcp', signal });
    const view = { result: { structuredContent: data } };
    const tool = {
        name: 'inventory_list',
        description: 'Stock',
        inputSchema: {},
        execute: async () => ({ data, view }),
    };
    const source = new PuiFakeChatTools([tool]);
    const adapted = inventoryTools(source);
    const result = await adapted.tools()[0].execute({ query: 'Pencil' }, signal);
    expect(result.view).toBe(view);
    expect(view.result.structuredContent.items[0].id).toBe('item-07');
    expect(result.data).toEqual({
        products: [
            { name: 'Pencil', unitsInStock: 27, status: 'Draft' },
            { name: 'Pencil case', unitsInStock: 32, status: 'Draft' },
        ],
        stockSummary: { products: 2, units: 59 },
    });
    const all = await listInventory.run({ query: '' }, { origin: 'agent-mcp', signal });
    source.replace([{ ...tool, execute: async () => ({ data: all }) }]);
    await expect(adapted.tools()[0].execute({}, signal)).resolves.toMatchObject({
        data: { stockSummary: { products: 24, units: 653 }, outOfStock: ['Eraser'] },
    });
    source.replace([{ ...tool, execute: async () => ({ data: { items: [{ stock: 'unknown' }] } }) }]);
    await expect(adapted.tools()[0].execute({}, signal)).resolves.toEqual({
        isError: true,
        data: 'Invalid inventory response.',
    });
});

it('keeps proposed changes in the view, separate from the model-facing outcome', async () => {
    const signal = new AbortController().signal;
    const data = await proposePublication.run({ query: '' }, { origin: 'agent-mcp', signal });
    const view = { result: { structuredContent: data } };
    const tool = {
        name: 'inventory_publish',
        description: 'Propose',
        inputSchema: {},
        execute: async () => ({ data, view }),
    };
    const source = new PuiFakeChatTools([tool]);
    const adapted = inventoryTools(source);
    const proposal = await adapted.tools()[0].execute({}, signal);
    expect(proposal.view).toBe(view);
    expect(proposal.data).toEqual({ draftProducts: 24, status: 'Proposed for review', published: false });
    source.replace([{ ...tool, execute: async () => ({ data: { version: 2 }, view }) }]);
    await expect(adapted.tools()[0].execute({}, signal)).resolves.toEqual({
        data: 'No publication proposal available.',
        isError: true,
    });
});

it('describes publication and the exact app-only selection from local product records', () => {
    expect(inventorySummary('inventory_publish', { query: '' })?.description).toContain('all 24 products');
    expect(inventorySummary('inventory_publish', { query: '' })?.approveLabel).toBe('Choose products');
    expect(inventorySummary('inventory_publish', { query: 'Ink' })?.description).toContain('“Ink”');
    const summary = inventorySummary('inventory_publish.commit', { input: { query: '' }, ids: ['item-07', 'item-01'] });
    expect(summary?.title).toBe('Publish 2 products');
    expect(summary?.approveLabel).toBe('Publish selection');
    expect(summary?.description).toContain('Pencil, Notebook');
    expect(summary?.description).not.toContain('Ink');
    expect(inventorySummary('inventory_publish.commit', { input: {}, ids: ['item-07'] })?.title).toBe(
        'Publish 1 product'
    );
    expect(inventorySummary('pin_product', { name: 'Pen' })?.description).toContain('“Pen”');
    expect(inventorySummary('pin_product', { name: 'Pen' })?.approveLabel).toBe('Pin product');
});

it('leaves unfamiliar names, extra arguments and inconsistent selections for full inspection', () => {
    expect(inventorySummary('unknown', {})).toBeUndefined();
    expect(inventorySummary('inventory_list', { query: ' Ink ' })?.title).toBe('Stock for “Ink”');
    expect(inventorySummary('inventory_list', { query: '' })?.title).toBe('Stock check');
    expect(inventorySummary('inventory_list', { query: 'Ink', other: true })).toBeUndefined();
    expect(inventorySummary('pin_product', { name: 'Ink', other: true })).toBeUndefined();
    for (const invalid of [
        { input: {}, ids: [] },
        { input: {}, ids: ['item-99'] },
        { input: { query: 'Ink' }, ids: ['item-01'] },
        { input: {}, ids: ['item-01', 'item-01'] },
        { input: {}, ids: ['item-01'], extra: true },
    ])
        expect(inventorySummary('inventory_publish.commit', invalid)).toBeUndefined();
});

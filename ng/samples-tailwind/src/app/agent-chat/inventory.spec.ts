import { expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { PuiFakeChatTools } from '@nexplore/practices-ui-tailwind/chat-testing';
import { proposePublication } from '../agent/inventory.tool';
import { inventorySummary, inventoryTools } from './inventory';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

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
    expect(proposal.data).toEqual('24 draft products proposed for review. Nothing has been published or saved.');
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

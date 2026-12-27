import { expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { PuiFakeChatTools } from '@nexplore/practices-ui-tailwind/chat-testing';
import { proposePublication } from '../agent/inventory.tool';
import { inventoryTools } from './inventory';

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

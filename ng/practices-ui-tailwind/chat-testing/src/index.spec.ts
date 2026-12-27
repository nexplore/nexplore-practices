import { expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { PuiChatController, PuiChatRequest } from '@nexplore/practices-ui-tailwind';
import { PuiFakeChatTools, PuiScriptedChatModel } from './index';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

it('records calls and model steps in order while fake discovery remains reactive', async () => {
    const model = new PuiScriptedChatModel(function* (request, index) {
        if (index === 0) yield { type: 'tool-call', name: 'stock', callId: 's', input: { id: 4 } };
        else yield { type: 'text', text: request.messages.length + ' turns' };
    });
    const tools = new PuiFakeChatTools();
    const chat = new PuiChatController({ model, sources: [tools] });
    expect(chat.tools()).toEqual([]);
    tools.replace([
        {
            name: 'stock',
            description: 'Stock',
            inputSchema: {},
            annotations: { readOnlyHint: true },
            execute: async () => ({ data: 2 }),
        },
    ]);
    await chat.send('Check stock');
    expect(model.requests).toHaveLength(2);
    expect(chat.messages()[1].parts.at(-1)).toEqual({ type: 'text', text: '3 turns' });
    expect(tools.calls).toEqual([{ name: 'stock', input: { id: 4 }, signal: model.requests[0].signal }]);
    tools.replace([]);
    expect(chat.tools()).toEqual([]);
});

it('rejects late script events and ignores a step that was already aborted', async () => {
    const model = new PuiScriptedChatModel(async function* () {
        yield { type: 'text', text: 'first' };
        yield { type: 'text', text: 'second' };
    });
    const controller = new AbortController();
    const request: PuiChatRequest = { messages: [], context: '', tools: [], signal: controller.signal };
    const stream = model.stream(request);
    await expect(stream.next()).resolves.toMatchObject({ value: { text: 'first' } });
    controller.abort();
    await expect(stream.next()).rejects.toMatchObject({ name: 'AbortError' });
    await expect(model.stream(request).next()).rejects.toMatchObject({ name: 'AbortError' });
    expect(model.requests).toHaveLength(1);
});

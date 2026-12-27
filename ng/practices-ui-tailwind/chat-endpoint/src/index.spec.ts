/** @jest-environment node */
import { expect, it, jest } from '@jest/globals';
import type { PuiChatEvent, PuiChatRequest } from '@nexplore/practices-ui-tailwind';
import { PuiEndpointChatModel } from './index';

const url = 'https://example.org/assistant';
const request = (signal: AbortSignal): PuiChatRequest => ({
    signal,
    messages: [],
    tools: [],
    context: 'Answer briefly.',
});
function model(fetch: typeof globalThis.fetch) {
    return new PuiEndpointChatModel({ id: 'local', url, fetch, capabilities: { tools: true } });
}
async function collect(events: AsyncIterable<PuiChatEvent>) {
    const received: PuiChatEvent[] = [];
    for await (const event of events) received.push(event);
    return received;
}
const headers = { 'Content-Type': 'text/event-stream; charset=utf-8' };

it('decodes split UTF-8, comments, mixed line endings, calls and usage in order', async () => {
    const events: PuiChatEvent[] = [
        { type: 'text', text: '🥝' },
        { type: 'tool-call', name: 'list', callId: 'one', input: { query: 'ink' } },
        { type: 'usage', usage: { inputTokens: 17, outputTokens: 4 } },
    ];
    const data =
        ': ping\n\n' + events.map((e) => 'data: ' + JSON.stringify(e) + '\r\n\r\n').join('') + 'data: [DONE]\n\n';
    const fetch = jest.fn<typeof globalThis.fetch>().mockResolvedValue(
        new Response(
            new ReadableStream({
                start(controller) {
                    for (const byte of new TextEncoder().encode(data)) controller.enqueue(Uint8Array.of(byte));
                    controller.close();
                },
            }),
            { headers }
        )
    );
    const signal = new AbortController().signal;
    expect(await collect(model(fetch).stream(request(signal)))).toEqual(events);
    expect(fetch).toHaveBeenCalledWith(
        url,
        expect.objectContaining({ signal, method: 'POST', credentials: 'omit', redirect: 'error' })
    );
    expect(JSON.parse(String(fetch.mock.calls[0][1]?.body))).toEqual({
        model: 'local',
        messages: [],
        context: 'Answer briefly.',
        tools: [],
    });
});

it('cancels an in-flight response and its reader', async () => {
    const cancel = jest.fn<() => void>();
    const response = new Response(
        new ReadableStream({
            start(c) {
                c.enqueue(new TextEncoder().encode('data: {"type":"text","text":"hi"}\n\n'));
            },
            cancel,
        }),
        { headers }
    );
    const abort = new AbortController();
    const stream = model(async () => response).stream(request(abort.signal));
    await stream.next();
    const next = stream.next();
    abort.abort();
    await expect(next).rejects.toMatchObject({ name: 'AbortError' });
    expect(cancel).toHaveBeenCalled();
    expect(response.body?.locked).toBe(false);
});

it('requires a complete response, rejects unknown events and treats text as text', async () => {
    const signal = new AbortController().signal;
    for (const body of [
        'data: {"type":"text","text":"interrupted"}\n\n',
        'data: {"type":"approve"}\n\ndata: [DONE]\n\n',
    ]) {
        await expect(
            collect(model(async () => new Response(body, { headers })).stream(request(signal)))
        ).rejects.toThrow();
    }
    await expect(
        collect(model(async () => new Response('no', { status: 403 })).stream(request(signal)))
    ).rejects.toThrow('403');
    const malformed = 'data: {"type":"tool-call","name":"edit"}\n\ndata: [DONE]\n\n';
    expect(
        await collect(model(async () => new Response(malformed, { headers })).stream(request(signal)))
    ).toMatchObject([{ type: 'tool-error' }]);
});

import type { PuiChatEvent, PuiChatModel, PuiChatRequest } from '@nexplore/practices-ui-tailwind';

export interface PuiChatEndpointOptions {
    readonly id: string;
    readonly url: string | URL;
    readonly capabilities: PuiChatModel['capabilities'];
    readonly headers?: HeadersInit;
    readonly fetch?: typeof fetch;
}

function record(value: unknown): value is Record<string, unknown> {
    return !!value && typeof value === 'object' && !Array.isArray(value);
}

/** The endpoint speaks server-sent events. A text delta is never interpreted as a tool invocation. */
function eventFromData(data: string): PuiChatEvent {
    const value: unknown = JSON.parse(data);
    if (!record(value)) throw new TypeError('Invalid event');
    const { type, text, name, callId, input, title, url, error, usage, mediaType } = value;
    switch (type) {
        case 'text':
        case 'reasoning':
            if (typeof text === 'string') return { type, text };
            break;
        case 'tool-call':
            if (typeof callId === 'string' && typeof name === 'string' && record(input))
                return { type, callId, name, input };
            return { type: 'tool-error', name: typeof name === 'string' ? name : '', error: 'Incomplete tool call' };
        case 'tool-error':
            if (typeof name === 'string' && typeof error === 'string') return { type, name, error };
            break;
        case 'source':
            if (typeof title === 'string' && typeof url === 'string') return { type, title, url };
            break;
        case 'file':
            if (typeof name === 'string' && typeof url === 'string' && typeof mediaType === 'string')
                return { type, name, url, mediaType };
            break;
        case 'data':
            if (typeof name === 'string') return { type, name, data: value['data'] };
            break;
        case 'usage':
            if (record(usage)) {
                const { inputTokens, outputTokens } = usage;
                if (
                    typeof inputTokens === 'number' &&
                    typeof outputTokens === 'number' &&
                    [inputTokens, outputTokens].every((count) => count >= 0 && Number.isSafeInteger(count))
                )
                    return { type, usage: { inputTokens, outputTokens } };
            }
    }
    throw new TypeError('Invalid event');
}

async function* readEvents(stream: ReadableStream<Uint8Array>, signal: AbortSignal): AsyncIterable<PuiChatEvent> {
    const reader = stream.getReader();
    const decoder = new TextDecoder('utf-8', { fatal: true });
    const abort = () => void reader.cancel(signal.reason).catch(() => undefined);
    signal.addEventListener('abort', abort, { once: true });
    let pending = '';
    const limit = 1024 * 1024;
    try {
        while (true) {
            signal.throwIfAborted();
            const { done, value } = await reader.read();
            signal.throwIfAborted();
            pending += decoder.decode(value, { stream: !done });
            // Wait for a split CRLF before treating a carriage return as a line ending.
            const complete = !done && pending.endsWith('\r') ? pending.slice(0, -1) : pending;
            const frames = complete.replace(/\r\n?/g, '\n').split('\n\n');
            pending = (frames.pop() ?? '') + (complete === pending ? '' : '\r');
            if (pending.length > limit) throw new RangeError('Event too large');
            for (const frame of frames) {
                signal.throwIfAborted();
                if (frame.length > limit) throw new RangeError('Event too large');
                const lines = frame.split('\n').filter((line) => line.startsWith('data:'));
                if (!lines.length) continue;
                const data = lines.map((line) => line.slice(5).replace(/^ /, '')).join('\n');
                if (data === '[DONE]') return;
                yield eventFromData(data);
            }
            if (done) throw new Error('Incomplete chat response');
        }
    } finally {
        signal.removeEventListener('abort', abort);
        await reader.cancel().catch(() => undefined);
        reader.releaseLock();
    }
}

export class PuiEndpointChatModel implements PuiChatModel {
    readonly id: string;
    readonly capabilities: PuiChatModel['capabilities'];
    constructor(private readonly options: PuiChatEndpointOptions) {
        this.id = options.id;
        this.capabilities = options.capabilities;
    }
    async *stream({ signal, context, messages, tools }: PuiChatRequest) {
        signal.throwIfAborted();
        const headers = new Headers(this.options.headers);
        headers.set('Content-Type', 'application/json');
        headers.set('Accept', 'text/event-stream');
        const send = this.options.fetch ?? globalThis.fetch;
        const response = await send(this.options.url, {
            method: 'POST',
            headers,
            signal,
            credentials: 'omit',
            redirect: 'error',
            cache: 'no-store',
            body: JSON.stringify({ model: this.id, context, messages, tools: this.capabilities.tools ? tools : [] }),
        });
        if (
            !response.ok ||
            !response.body ||
            response.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'text/event-stream'
        ) {
            await response.body?.cancel();
            throw new Error('Invalid chat response (' + response.status + ')');
        }
        yield* readEvents(response.body, signal);
    }
}

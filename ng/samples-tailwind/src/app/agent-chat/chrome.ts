import { signal } from '@angular/core';
import type {
    PuiChatEvent,
    PuiChatModel,
    PuiChatRequest,
    PuiChatToolDefinition,
    PuiChatTurn,
} from '@nexplore/practices-ui-tailwind';

type Availability = 'available' | 'downloadable' | 'downloading' | 'unavailable';
interface NativeContent {
    type: string;
    value: unknown;
}
interface NativeMessage {
    role: 'user' | 'assistant' | 'system';
    content: string | NativeContent[];
}
interface Call {
    callId: string;
    name: string;
    arguments?: Record<string, unknown> | null;
}
type Expected = { type: string; languages?: string[] };
interface Options {
    expectedInputs: Expected[];
    expectedOutputs: Expected[];
    tools?: readonly PuiChatToolDefinition[];
}
interface ChromeSession {
    promptStreaming(
        messages: NativeMessage[],
        options: { signal: AbortSignal }
    ): ReadableStream<string | NativeContent | NativeContent[]>;
    destroy(): void;
}
export interface ChromeApi {
    LanguageModel?: {
        availability(options: Options): Promise<Availability>;
        create(options: Options & { initialPrompts: NativeMessage[]; signal: AbortSignal }): Promise<ChromeSession>;
    };
    LanguageModelToolCall?: new (init: Call) => Call;
    LanguageModelToolSuccess?: new (init: { callId: string; name: string; result: NativeContent[] }) => unknown;
    LanguageModelToolError?: new (init: { callId: string; name: string; errorMessage: string }) => unknown;
}

function options(tools: readonly PuiChatToolDefinition[] = []): Options {
    const text = { type: 'text', languages: ['en'] };
    return tools.length
        ? {
              expectedInputs: [text, { type: 'tool-call' }, { type: 'tool-response' }],
              expectedOutputs: [text, { type: 'tool-call' }],
              tools,
          }
        : { expectedInputs: [text], expectedOutputs: [text] };
}

function transcript(messages: readonly PuiChatTurn[], api: ChromeApi, tools: boolean): NativeMessage[] {
    const { LanguageModelToolCall, LanguageModelToolSuccess, LanguageModelToolError } = api;
    const result: NativeMessage[] = [];
    for (const turn of messages) {
        if (turn.role === 'tool') {
            if (!tools || !LanguageModelToolSuccess || !LanguageModelToolError) continue;
            const { callId, name, trust, truncated, text } = turn;
            const value = turn.isError
                ? new LanguageModelToolError({ callId, name, errorMessage: trust + ' · ' + text })
                : new LanguageModelToolSuccess({
                      callId,
                      name,
                      result: [{ type: 'object', value: { trust, truncated, data: text } }],
                  });
            result.push({ role: 'user', content: [{ type: 'tool-response', value }] });
            continue;
        }
        const content: NativeContent[] = [];
        for (const part of turn.parts) {
            if (part.type === 'text') content.push({ type: 'text', value: part.text });
            else if (part.type === 'tool-call' && tools && LanguageModelToolCall) {
                const value = new LanguageModelToolCall({
                    callId: part.callId,
                    name: part.name,
                    arguments: part.input,
                });
                content.push({ type: 'tool-call', value });
            }
        }
        if (content.length) result.push({ role: turn.role, content });
    }
    return result;
}

/** Detect the native tool types as well as a session accepting tools. A text-only session receives no tools. */
export class ChromeChatModel implements PuiChatModel {
    readonly id = 'chrome';
    readonly availability = signal<Availability | 'checking'>('checking');
    private readonly supported = signal(false);
    get capabilities() {
        return { tools: this.supported() };
    }

    constructor(private readonly api: ChromeApi = globalThis as ChromeApi) {}
    async detect() {
        const factory = this.api.LanguageModel;
        this.supported.set(false);
        if (!factory || typeof factory.create !== 'function' || typeof factory.availability !== 'function') {
            this.availability.set('unavailable');
            return;
        }
        let text: Availability;
        try {
            text = await factory.availability(options());
        } catch {
            this.availability.set('unavailable');
            return;
        }
        if (
            text !== 'unavailable' &&
            this.api.LanguageModelToolCall &&
            this.api.LanguageModelToolSuccess &&
            this.api.LanguageModelToolError
        ) {
            try {
                const native = await factory.availability(
                    options([
                        {
                            name: 'search_components',
                            description: 'Search the component guide',
                            inputSchema: {
                                type: 'object',
                                properties: { query: { type: 'string' } },
                                required: ['query'],
                            },
                        },
                    ])
                );
                if (native !== 'unavailable') {
                    this.supported.set(true);
                    this.availability.set(native);
                    return;
                }
            } catch {
                // Some implementations support text while rejecting tool modalities.
            }
        }
        this.availability.set(text);
    }

    async *stream(request: PuiChatRequest): AsyncIterable<PuiChatEvent> {
        const { LanguageModel, LanguageModelToolCall } = this.api;
        if (!LanguageModel || this.availability() === 'unavailable' || this.availability() === 'checking')
            throw new Error('Chrome AI unavailable');
        const { signal, context } = request;
        signal.throwIfAborted();
        const tools = this.supported() ? request.tools : [];
        const session = await LanguageModel.create({
            ...options(tools),
            signal,
            initialPrompts: context ? [{ role: 'system', content: context }] : [],
        });
        try {
            this.availability.set('available');
            signal.throwIfAborted();
            const input = transcript(request.messages, this.api, tools.length > 0);
            const reader = session.promptStreaming(input, { signal }).getReader();
            try {
                while (true) {
                    const { value, done } = await reader.read();
                    signal.throwIfAborted();
                    if (done) break;
                    if (typeof value === 'string') {
                        yield { type: 'text', text: value };
                        continue;
                    }
                    for (const chunk of Array.isArray(value) ? value : [value]) {
                        if (chunk.type === 'text' && typeof chunk.value === 'string')
                            yield { type: 'text', text: chunk.value };
                        if (chunk.type === 'tool-call') {
                            if (
                                !tools.length ||
                                !LanguageModelToolCall ||
                                !(chunk.value instanceof LanguageModelToolCall)
                            ) {
                                yield { type: 'tool-error', name: 'Chrome AI', error: 'Invalid native tool call.' };
                                return;
                            }
                            const { name, callId, arguments: args } = chunk.value;
                            yield { type: 'tool-call', callId, name, input: args ?? {} };
                        }
                    }
                }
            } finally {
                await reader.cancel().catch(() => undefined);
                reader.releaseLock();
            }
        } finally {
            session.destroy();
        }
    }
}

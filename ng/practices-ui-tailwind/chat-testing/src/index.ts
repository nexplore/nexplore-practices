import { signal } from '@angular/core';
import type {
    PuiChatEvent,
    PuiChatModel,
    PuiChatRequest,
    PuiChatTool,
    PuiChatToolSource,
} from '@nexplore/practices-ui-tailwind';

export type PuiChatScript = (
    request: PuiChatRequest,
    index: number
) => Iterable<PuiChatEvent> | AsyncIterable<PuiChatEvent>;

/** One script invocation per model step, including follow-ups with tool results. */
export class PuiScriptedChatModel implements PuiChatModel {
    readonly capabilities = { tools: true };
    readonly requests: PuiChatRequest[] = [];
    constructor(
        private readonly script: PuiChatScript,
        readonly id = 'scripted'
    ) {}
    async *stream(request: PuiChatRequest) {
        request.signal.throwIfAborted();
        const index = this.requests.push(request) - 1;
        for await (const event of this.script(request, index)) {
            request.signal.throwIfAborted();
            yield event;
        }
    }
}

export class PuiFakeChatTools implements PuiChatToolSource {
    readonly tools = signal<readonly PuiChatTool[]>([]);
    readonly calls: { name: string; input: Record<string, unknown>; signal: AbortSignal }[] = [];
    constructor(tools: readonly PuiChatTool[] = []) {
        this.replace(tools);
    }
    replace(tools: readonly PuiChatTool[]) {
        this.tools.set(
            tools.map((tool) => ({
                ...tool,
                execute: (input, signal) => {
                    this.calls.push({ name: tool.name, input, signal });
                    return tool.execute(input, signal);
                },
            }))
        );
    }
}

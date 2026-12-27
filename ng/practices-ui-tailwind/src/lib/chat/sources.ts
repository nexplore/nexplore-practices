import { computed, signal } from '@angular/core';
import type { PuiActionAnnotations } from '../actions/action';
import type { PuiActionRegistry } from '../actions/registry';
import type { PuiChatTool, PuiChatToolSource } from './contracts';
import { RegistryChatTool } from './registry-tool';

/** Only actions explicitly offered on the chat surface participate. */
export function puiChatActions(registry: PuiActionRegistry): PuiChatToolSource {
    return {
        tools: computed(() =>
            registry
                .forSurface('chat')
                .filter((action) => action.run && (!action.input || action.input['~standard'].jsonSchema))
                .map((action) => new RegistryChatTool(registry, action))
        ),
    };
}

interface DiscoveredTool {
    readonly name: string;
    readonly description: string;
    readonly inputSchema?: Record<string, unknown> | null;
    readonly annotations?: PuiActionAnnotations;
    execute(input: Record<string, unknown>, options: { signal: AbortSignal }): Promise<unknown>;
}
interface DiscoveryContext {
    getTools(): Promise<readonly DiscoveredTool[]>;
}

/** Explicit discovery. Never requests another origin or synthesizes a call from a tool name. */
export class PuiWebMcpChatSource implements PuiChatToolSource {
    private readonly list = signal<readonly PuiChatTool[]>([]);
    private readonly context?: DiscoveryContext;
    private revision = 0;
    readonly tools = this.list.asReadonly();
    readonly available: boolean;
    constructor(document: Document) {
        try {
            const context = (document as Document & { modelContext?: DiscoveryContext }).modelContext;
            if (typeof context?.getTools === 'function') this.context = context;
        } catch {
            // A document can expose the property while a permissions policy prevents access.
        }
        this.available = !!this.context;
    }
    async refresh() {
        if (!this.context) return;
        const revision = ++this.revision;
        this.list.set([]);
        const tools = await this.context.getTools();
        if (revision !== this.revision) return;
        this.list.set(
            tools
                .filter((tool) => !!tool.description && typeof tool.execute === 'function')
                .map((tool) => ({
                    name: tool.name,
                    description: tool.description,
                    inputSchema: tool.inputSchema ?? { type: 'object', properties: {} },
                    annotations: tool.annotations,
                    execute: async (input, signal) => ({ data: await tool.execute(input, { signal }) }),
                }))
        );
    }
}

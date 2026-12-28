import { signal } from '@angular/core';
import type { CallToolResult } from '@modelcontextprotocol/client';
import type { McpUiMessageRequest } from '@modelcontextprotocol/ext-apps/app-bridge';
import {
    snapshotPuiToolInput,
    presentAction,
    puiChatLink,
    PuiChatApproval,
    PuiChatDecision,
} from '@nexplore/practices-ui-tailwind';
import { PuiMcpToolDeclined } from '@nexplore/practices-ui-tailwind/mcp-app';
import type { PuiMcpAppView } from '@nexplore/practices-ui-tailwind/chat-mcp';

const denied = (): CallToolResult => ({ isError: true, content: [] });

/** UI messages may propose a local draft. A view can neither send a chat turn nor grant itself a permission. */
export class PuiMcpViewRequests {
    private readonly pending = signal<{ id: string; url: string } | PuiChatApproval | undefined>(undefined);
    readonly request = this.pending.asReadonly();
    private visible = true;
    private readonly showing = signal(false);
    readonly presenting = this.showing.asReadonly();
    private next = 0;
    private decide?: (answer: boolean) => void;
    private applying = false;
    constructor(
        private readonly view: PuiMcpAppView,
        private readonly draft: (text: string) => void,
        private readonly lifetime: AbortSignal
    ) {}

    suggest({ role, content }: McpUiMessageRequest['params']) {
        if (
            role !== 'user' ||
            this.lifetime.aborted ||
            !content.length ||
            !content.every((part) => part.type === 'text')
        )
            return { isError: true };
        const text = content
            .map((part) => (part.type === 'text' ? part.text : ''))
            .join('\n')
            .trim();
        if (!text || text.length > 4096) return { isError: true };
        this.draft(text);
        return {};
    }
    /** Hiding a view suspends its prompt without answering it. Only a human can reopen it. */
    setVisible(visible: boolean) {
        this.visible = visible;
        if (!visible) this.showing.set(false);
    }

    resume() {
        if (this.visible && this.pending()) this.showing.set(true);
    }

    respond({ id, approved }: PuiChatDecision) {
        if (this.presenting() && id === this.request()?.id) this.decide?.(approved);
    }
    private async ask(name: string, input: unknown, stop: AbortSignal, url?: string) {
        if (this.pending() || this.applying || stop.aborted) return false;
        const id = String(++this.next);
        try {
            return await presentAction(
                ({ decide, ...details }) => {
                    this.decide = decide;
                    this.showing.set(this.visible);
                    this.pending.set(url ? { id, url } : { ...details, id, name, callId: id });
                },
                { origin: 'agent-mcp', title: name, input },
                stop
            );
        } finally {
            this.decide = undefined;
            this.pending.set(undefined);
            this.showing.set(false);
        }
    }
    async link(value: string, abort: AbortSignal) {
        const url = puiChatLink(value);
        if (!url) return { isError: true };
        // The default part uses a normal anchor. Only a deliberate click on the displayed URL navigates.
        return { isError: !(await this.ask('', undefined, AbortSignal.any([abort, this.lifetime]), url)) };
    }
    async call(name: string, args: Record<string, unknown>, abort: AbortSignal): Promise<CallToolResult> {
        if (!this.view.appTools.includes(name)) return denied();
        const signal = AbortSignal.any([abort, this.lifetime]);
        const input = snapshotPuiToolInput(args);
        if (!input) return denied();
        if (!(await this.ask(name, input, signal)) || signal.aborted) {
            return { ...denied(), _meta: { [PuiMcpToolDeclined.metadata]: 'declined' } };
        }
        this.applying = true;
        try {
            return await this.view.call(name, input, signal);
        } catch {
            return denied();
        } finally {
            this.applying = false;
        }
    }
}

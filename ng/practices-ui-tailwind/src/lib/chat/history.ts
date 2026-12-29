import { computed, signal } from '@angular/core';
import type { PuiChatMessage, PuiChatPart, PuiChatTurn, PuiChatUsage } from './contracts';
import { addUsage } from './transcript';

export interface ChatHistoryEntry {
    readonly parent?: string;
    readonly message: PuiChatMessage;
    readonly turns: readonly PuiChatTurn[];
    readonly allowedTools?: ReadonlySet<string>;
}

/** A branch keeps its own model transcript. Browsing it never replays a tool. */
export class ChatHistory {
    private readonly entries = signal<readonly ChatHistoryEntry[]>([]);
    private readonly leaf = signal<string | undefined>(undefined);
    private serial = 0;
    readonly path = computed(() => {
        const map = new Map(this.entries().map((entry) => [entry.message.id, entry]));
        const path: ChatHistoryEntry[] = [];
        for (let id = this.leaf(); id;) {
            const entry = map.get(id);
            if (!entry) break;
            path.push(entry);
            id = entry.parent;
        }
        return path.reverse();
    });
    readonly last = computed(() => this.path()[this.path().length - 1] as ChatHistoryEntry | undefined);
    readonly messages = computed(() => this.path().map((entry) => entry.message));
    readonly usage = computed(() => this.messages().reduce((sum, m) => addUsage(sum, m.usage), addUsage()));

    clear() {
        // Never reuse message IDs. An old selection must not point at a new branch.
        this.leaf.set(undefined);
        this.entries.set([]);
    }

    addUser(
        parts: Extract<PuiChatTurn, { role: 'user' }>['parts'],
        parent: string | undefined,
        allowedTools?: ReadonlySet<string>
    ) {
        return this.append({ role: 'user', parts }, parent, [{ role: 'user', parts }], allowedTools);
    }
    addAssistant(parent: string, modelId: string) {
        return this.append({ role: 'assistant', modelId, parts: [] }, parent, []);
    }
    private append(
        message: Omit<PuiChatMessage, 'id'>,
        parent: string | undefined,
        turns: readonly PuiChatTurn[],
        allowedTools?: ReadonlySet<string>
    ): ChatHistoryEntry {
        const id = String(++this.serial);
        const entry = { message: { ...message, id }, parent, turns, allowedTools };
        this.entries.update((entries) => [...entries, entry]);
        this.leaf.set(id);
        return entry;
    }
    update(id: string, parts: readonly PuiChatPart[], usage: PuiChatUsage, turns: readonly PuiChatTurn[]) {
        this.entries.update((entries) =>
            entries.map((e) => (e.message.id === id ? { ...e, message: { ...e.message, parts, usage }, turns } : e))
        );
    }
    branches(id: string) {
        const entries = this.entries();
        const selected = entries.find((e) => e.message.id === id);
        if (!selected) return [];
        return entries.filter((e) => e.parent === selected.parent).map((e) => e.message);
    }
    select(id: string) {
        const entries = this.entries();
        if (!entries.some((entry) => entry.message.id === id)) return;
        const lastChild = new Map(entries.map((entry) => [entry.parent, entry.message.id]));
        let leaf = id;
        let child = lastChild.get(leaf);
        while (child) {
            leaf = child;
            child = lastChild.get(leaf);
        }
        this.leaf.set(leaf);
    }
}

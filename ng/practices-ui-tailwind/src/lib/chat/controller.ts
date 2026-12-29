import { computed, isSignal, signal } from '@angular/core';
import { isReadOnlyAction } from '../actions/action';
import { presentAction, PuiPendingAction } from '../actions/confirmation';
import type {
    PuiChatApproval,
    PuiChatDecision,
    PuiChatFile,
    PuiChatModel,
    PuiChatOptions,
    PuiChatPart,
    PuiChatPrompt,
    PuiChatStatus,
    PuiChatTool,
    PuiChatToolPart,
    PuiChatToolResult,
    PuiChatTurn,
} from './contracts';
import { ChatHistory, ChatHistoryEntry } from './history';
import { RegistryChatTool } from './registry-tool';
import { addUsage, appendContent, assistantTurns, snapshotPuiToolInput } from './transcript';

function positive(value: number) {
    if (!Number.isSafeInteger(value) || value < 1) throw new RangeError('Expected a positive integer');
    return value;
}

interface ConversationRun {
    readonly abort: AbortController;
    readonly id: string;
    readonly finish: () => void;
}

/** Create one controller for each conversation. An adapter streams one step. Only the controller can start another. */
export class PuiChatController {
    private readonly history = new ChatHistory();
    private readonly state = signal<PuiChatStatus>('idle');
    private readonly failure = signal<unknown>(undefined);
    private readonly pending = signal<PuiChatApproval | undefined>(undefined);
    private decide?: PuiPendingAction['decide'];
    private serial = 0;
    private run?: ConversationRun;
    private readonly maxSteps: number;
    private readonly maxChars: number;
    private readonly catalog = computed(() => {
        const tools = this.options.sources?.flatMap((source) => source.tools()) ?? [];
        const names = new Set<string>();
        const conflicts = new Set<string>();
        for (const tool of tools) {
            if (names.has(tool.name)) conflicts.add(tool.name);
            names.add(tool.name);
        }
        return { tools: tools.filter((tool) => !!tool.name && !conflicts.has(tool.name)), conflicts: [...conflicts] };
    });
    readonly tools = computed(() => this.catalog().tools);
    readonly conflicts = computed(() => this.catalog().conflicts);
    readonly messages = this.history.messages;
    readonly status = this.state.asReadonly();
    readonly error = this.failure.asReadonly();
    readonly usage = this.history.usage;
    readonly busy = computed(() => ['running', 'streaming', 'approval'].includes(this.status()));
    readonly pendingApprovals = computed(() => {
        const pending = this.pending();
        return pending ? [pending] : [];
    });
    readonly context = signal('');
    readonly model = computed(() => (isSignal(this.options.model) ? this.options.model() : this.options.model));

    constructor(private readonly options: PuiChatOptions) {
        this.maxSteps = positive(options.maxSteps ?? 5);
        this.maxChars = positive(options.maxResultChars ?? 8192);
        this.context.set(options.context ?? '');
    }
    async send(prompt: PuiChatPrompt, files: readonly PuiChatFile[] = []) {
        const text = typeof prompt === 'string' ? prompt : prompt.text;
        if (this.run || (!text.trim() && !files.length)) return;
        if (files.length && !this.model().capabilities.files) throw new Error('Model does not support files');
        const parent = this.history.last()?.message.id;
        const allowed = typeof prompt === 'string' ? undefined : new Set(prompt.allowedTools);
        await this.start(this.history.addUser([{ type: 'text', text }, ...files], parent, allowed));
    }
    async edit(id: string, text: string) {
        const entry = this.history.path().find((e) => e.message.id === id);
        if (this.run || entry?.message.role !== 'user' || !text.trim()) return;
        const files = entry.message.parts.filter((p): p is PuiChatFile => p.type === 'file');
        await this.start(this.history.addUser([{ type: 'text', text }, ...files], entry.parent, entry.allowedTools));
    }
    async regenerate(id = this.history.last()?.message.id) {
        const path = this.history.path();
        const answer = path.find((entry) => entry.message.id === id);
        if (this.run || answer?.message.role !== 'assistant') return;
        const question = path.find((entry) => entry.message.id === answer.parent);
        if (question) await this.start(question);
    }
    branches(id: string) {
        return this.history.branches(id);
    }
    /** Clear every branch between turns. A request or pending decision must first finish or be stopped. */
    clearHistory(): boolean {
        if (this.run) return false;
        this.history.clear();
        this.failure.set(undefined);
        this.state.set('idle');
        return true;
    }
    selectBranch(id: string) {
        if (this.run) return;
        this.history.select(id);
        this.state.set('idle');
        this.failure.set(undefined);
    }
    respond(decision: PuiChatDecision) {
        if (this.pending()?.id === decision.id) this.decide?.(decision.approved);
    }
    stop() {
        const active = this.run;
        if (!active) return;
        this.cancelParts(active);
        this.state.set('stopped');
        this.clear(active);
        active.finish();
    }

    private cancelParts(active: ConversationRun) {
        active.abort.abort();
        const entry = this.history.last();
        if (entry?.message.id === active.id) {
            const parts = entry.message.parts.map((part): PuiChatPart =>
                part.type === 'tool-call' && ['queued', 'approval', 'running'].includes(part.state)
                    ? { ...part, state: 'cancelled' }
                    : part
            );
            this.history.update(active.id, parts, entry.message.usage ?? addUsage(), entry.turns);
        }
    }

    private clear(active: ConversationRun) {
        if (this.run !== active) return;
        this.decide = undefined;
        this.pending.set(undefined);
        this.run = undefined;
    }

    private async start(question: ChatHistoryEntry) {
        this.failure.set(undefined);
        const model = this.model();
        const { id } = this.history.addAssistant(question.message.id, model.id).message;
        let finish!: () => void;
        const stopped = new Promise<void>((resolve) => (finish = resolve));
        const active: ConversationRun = { id, abort: new AbortController(), finish };
        this.run = active;
        try {
            // A slow adapter may take time to unwind. Its late events cannot mutate a stopped conversation.
            await Promise.race([this.generate(active, model, question), stopped]);
            if (this.run === active) this.state.set('idle');
        } catch (error) {
            if (this.run === active) {
                this.cancelParts(active);
                this.failure.set(error);
                this.state.set('error');
            }
        } finally {
            this.clear(active);
        }
    }

    private async generate(
        { abort: { signal }, id }: ConversationRun,
        model: PuiChatModel,
        question: ChatHistoryEntry
    ) {
        const context = this.context();
        const allowed = question.allowedTools;
        // A self-contained action needs no examples or untrusted results from earlier tools.
        // Keep the complete branch available for the next conversational follow-up.
        const previous = allowed ? question.turns : this.history.path().flatMap((entry) => entry.turns);
        let parts: readonly PuiChatPart[] = [];
        let turns: PuiChatTurn[] = [];
        let usage = addUsage();
        for (let step = 0; step < this.maxSteps; step++) {
            signal.throwIfAborted();
            this.state.set('streaming');
            const candidates = model.capabilities.tools ? this.tools() : [];
            const available = allowed ? candidates.filter((tool) => allowed.has(tool.name)) : candidates;
            const tools = available.map(({ name, description, inputSchema }) => ({ name, description, inputSchema }));
            const stream = model.stream({ messages: [...previous, ...turns], context, tools, signal });
            const start = parts.length;
            const ids = new Set<string>();
            const queue: PuiChatToolPart[] = [];
            const publish = () => this.history.update(id, parts, usage, turns);
            for await (const event of stream) {
                signal.throwIfAborted();
                if (event.type === 'usage') usage = addUsage(usage, event.usage);
                else if (event.type === 'tool-call' || event.type === 'tool-error') {
                    const args = event.type === 'tool-call' ? snapshotPuiToolInput(event.input) : undefined;
                    if (
                        event.type === 'tool-error' ||
                        !event.callId ||
                        !event.name ||
                        ids.has(event.callId) ||
                        !args ||
                        !available.some((t) => t.name === event.name)
                    ) {
                        parts = [
                            ...parts.map((p): PuiChatPart =>
                                p.type === 'tool-call' && p.state === 'queued' ? { ...p, state: 'cancelled' } : p
                            ),
                            {
                                type: 'tool-call',
                                name: event.name,
                                callId: 'invalid-' + ++this.serial,
                                input: {},
                                state: 'error',
                                result: {
                                    isError: true,
                                    data: event.type === 'tool-error' ? event.error : 'Invalid tool call',
                                },
                            },
                        ];
                        publish();
                        return;
                    }
                    ids.add(event.callId);
                    const call: PuiChatToolPart = {
                        type: 'tool-call',
                        callId: event.callId,
                        name: event.name,
                        input: args,
                        state: 'queued',
                    };
                    queue.push(call);
                    parts = [...parts, call];
                } else parts = appendContent(parts, event);
                publish();
            }
            signal.throwIfAborted();
            for (const call of queue) {
                const tool = available.find((t) => t.name === call.name);
                if (!tool) throw new Error('Unavailable tool');
                const update = (change: Partial<PuiChatToolPart>) => {
                    signal.throwIfAborted();
                    parts = parts.map((part, index) =>
                        index >= start && part.type === 'tool-call' && part.callId === call.callId
                            ? { ...part, ...change }
                            : part
                    );
                    publish();
                };
                await this.invoke(tool, call, signal, update);
                signal.throwIfAborted();
            }
            turns = [...turns, ...assistantTurns(parts.slice(start), this.maxChars)];
            publish();
            if (!queue.length) return;
        }
        throw new RangeError('Chat step limit reached');
    }

    private async invoke(
        tool: PuiChatTool,
        call: PuiChatToolPart,
        signal: AbortSignal,
        update: (part: Partial<PuiChatToolPart>) => void
    ) {
        let declined = false;
        const running = () => {
            signal.throwIfAborted();
            this.state.set('running');
            update({ state: 'running' });
        };
        const present = ({ decide, ...details }: PuiPendingAction) => {
            signal.throwIfAborted();
            this.decide = (approved) => {
                if (
                    approved &&
                    details.batch &&
                    (!details.batch.approved() || details.batch.busy() || details.batch.aborted())
                )
                    return;
                this.decide = undefined;
                this.pending.set(undefined);
                declined = !approved;
                running();
                decide(approved);
            };
            this.pending.set({ ...details, id: String(++this.serial), name: call.name, callId: call.callId });
            this.state.set('approval');
            update({ state: 'approval' });
        };
        running();
        try {
            if (!this.tools().includes(tool)) throw new Error('Unavailable tool');
            let result: PuiChatToolResult;
            if (tool instanceof RegistryChatTool) {
                result = await tool.execute(call.input, signal, present);
            } else {
                if (!isReadOnlyAction(tool.annotations)) {
                    const approved = await presentAction(
                        present,
                        {
                            title: tool.name,
                            description: tool.description,
                            input: call.input,
                            origin: 'agent-chat',
                        },
                        signal
                    );
                    signal.throwIfAborted();
                    if (!approved) {
                        update({ state: 'declined', result: { isError: true, data: 'Declined' } });
                        return;
                    }
                }
                if (!this.tools().includes(tool)) throw new Error('Unavailable tool');
                result = await tool.execute(call.input, signal);
            }
            update({ state: result.isError ? 'error' : 'complete', result });
        } catch (error) {
            signal.throwIfAborted();
            const cancelled = error instanceof DOMException && error.name === 'AbortError';
            update({
                state: declined ? 'declined' : cancelled ? 'cancelled' : 'error',
                result: {
                    isError: true,
                    data: declined ? 'Declined' : cancelled ? 'Cancelled' : 'Tool execution failed',
                },
            });
        } finally {
            if (!signal.aborted) {
                this.decide = undefined;
                this.pending.set(undefined);
            }
        }
    }
}

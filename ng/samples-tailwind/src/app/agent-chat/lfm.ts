import { signal } from '@angular/core';
import type { PuiChatEvent, PuiChatModel, PuiChatRequest } from '@nexplore/practices-ui-tailwind';
import type { LfmCommand, LfmReply } from './lfm-protocol';

export async function webGpuAvailable(device?: {
    requestAdapter(): Promise<{ features: { has(name: string): boolean } } | null>;
}) {
    try {
        const adapter = await device?.requestAdapter();
        return adapter?.features.has('shader-f16') ?? false;
    } catch {
        return false;
    }
}

/** A dedicated worker owns the runtime and cached GPU resources. Only a user action starts a download. */
export class LfmChatModel implements PuiChatModel {
    readonly id = 'lfm';
    readonly capabilities = { tools: true };
    readonly state = signal<'idle' | 'loading' | 'ready' | 'error'>('idle');
    readonly progress = signal<number | undefined>(undefined);
    private worker?: Worker;
    private serial = 0;
    private active?: { id: number; stream: ReadableStreamDefaultController<PuiChatEvent> };

    load(create: () => Worker) {
        if (this.worker) return;
        this.state.set('loading');
        this.progress.set(undefined);
        try {
            const worker = (this.worker = create());
            worker.onerror = () => {
                if (this.worker === worker) this.fail();
            };
            worker.onmessage = ({ data }: MessageEvent<LfmReply>) => {
                if (this.worker !== worker) return;
                if (data.type === 'progress') this.progress.set(data.value);
                else if (data.type === 'ready') this.state.set('ready');
                else if (data.type === 'error') this.fail();
                else if (this.active?.id === data.id) {
                    if (data.type === 'event') this.active.stream.enqueue(data.event);
                    else {
                        this.active.stream.close();
                        this.active = undefined;
                    }
                }
            };
            worker.postMessage({ type: 'load' } satisfies LfmCommand);
        } catch {
            this.fail();
        }
    }
    private fail() {
        this.dispose();
        this.state.set('error');
    }
    dispose() {
        this.active?.stream.error(new Error('Local model closed'));
        this.active = undefined;
        this.worker?.terminate();
        this.worker = undefined;
        this.state.set('idle');
        this.progress.set(undefined);
    }

    async *stream({ signal, ...request }: PuiChatRequest) {
        signal.throwIfAborted();
        if (!this.worker || this.state() !== 'ready' || this.active) throw new Error('Model unavailable');
        // Keep the active question, its calls and their native results together. Old page
        // snapshots can become stale after navigation. The guide supplies the current topic.
        let first = request.messages.length - 1;
        while (first > 0 && request.messages[first].role !== 'user') first--;
        const step = {
            ...request,
            messages: request.messages.slice(Math.max(0, first)),
            tools: request.messages.at(-1)?.role === 'tool' ? [] : request.tools,
        };
        const id = ++this.serial;
        const events = new ReadableStream<PuiChatEvent>({
            start: (stream) => {
                this.active = { id, stream };
            },
        });
        const reader = events.getReader();
        const stop = () => {
            if (this.active?.id !== id) return;
            this.worker?.postMessage({ type: 'stop', id } satisfies LfmCommand);
            this.active.stream.close();
            this.active = undefined;
        };
        signal.addEventListener('abort', stop, { once: true });
        try {
            this.worker.postMessage({ type: 'generate', id, request: step } satisfies LfmCommand);
            while (true) {
                const { value, done } = await reader.read();
                signal.throwIfAborted();
                if (done) return;
                yield value;
            }
        } finally {
            stop();
            signal.removeEventListener('abort', stop);
            reader.releaseLock();
        }
    }
}

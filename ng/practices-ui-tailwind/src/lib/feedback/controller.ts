import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { form, required } from '@angular/forms/signals';
import {
    feedbackRedactors,
    PUI_FEEDBACK_FALLBACK,
    PUI_FEEDBACK_REDACTORS,
    PUI_FEEDBACK_SCREENSHOT,
    PUI_FEEDBACK_SINKS,
    PUI_FEEDBACK_SOURCES,
    PUI_FEEDBACK_VERSION,
    PuiFeedbackDraft,
    PuiFeedbackPhase,
    PuiFeedbackReport,
    PuiFeedbackResult,
} from './contracts';
import {
    describeFeedbackElement,
    feedbackElement,
    feedbackNetwork,
    feedbackRoute,
    feedbackVersion,
    feedbackViewport,
    PUI_FEEDBACK_HTTP,
} from './sources';

@Injectable()
export class PuiFeedbackController {
    private readonly state = signal<PuiFeedbackPhase>('idle');
    readonly phase = this.state.asReadonly();
    readonly editing = computed(() => this.phase() === 'composing' || this.phase() === 'reviewing');
    readonly capturing = signal(false);
    readonly draft = signal<PuiFeedbackDraft>({ message: '', fields: {} });
    readonly form = form(this.draft, (schema) => required(schema.message));
    readonly origin = signal<PuiFeedbackReport['origin']>('user');
    readonly sinks = inject(PUI_FEEDBACK_SINKS, { optional: true }) ?? [];
    readonly sinkId = signal(this.sinks[0]?.id ?? '');
    readonly sink = computed(() => this.sinks.find((item) => item.id === this.sinkId()));
    readonly selected = signal<unknown>(null);
    readonly screenshot = signal<Blob | null>(null);
    readonly screenshotConsent = signal(false);
    readonly unavailable = signal(false);
    readonly busy = signal(false);
    readonly result = signal<PuiFeedbackResult | null>(null);
    private readonly snapshot = signal<PuiFeedbackReport | null>(null);
    readonly report = this.snapshot.asReadonly();
    readonly preview = computed(() => {
        const report = this.report();
        if (!report) return '';
        if (this.reviewedSink?.preview) return this.reviewedSink.preview(report, this.prepared);
        const { attachments, ...data } = report;
        return JSON.stringify({ ...data, attachments: attachments.map((file) => file.name) }, null, 2);
    });
    readonly target = signal<Element | DOMRect | undefined>(undefined);
    readonly primary = inject(PUI_FEEDBACK_SCREENSHOT, { optional: true });
    readonly fallback = inject(PUI_FEEDBACK_FALLBACK, { optional: true });
    private readonly version = inject(PUI_FEEDBACK_VERSION, { optional: true });
    private readonly redactors = inject(PUI_FEEDBACK_REDACTORS, { optional: true }) ?? feedbackRedactors();
    private readonly network = inject(PUI_FEEDBACK_HTTP, { optional: true });
    readonly sources = [
        feedbackRoute(),
        feedbackViewport(),
        ...(this.version ? [feedbackVersion(this.version)] : []),
        feedbackElement(() => this.selected()),
        ...(this.network ? [feedbackNetwork(this.network)] : []),
        ...(inject(PUI_FEEDBACK_SOURCES, { optional: true }) ?? []),
    ].filter((source, index, items) => !items.slice(index + 1).some((item) => item.id === source.id));
    readonly consent = signal<Record<string, boolean>>({});
    private trigger?: HTMLElement;
    private returnFocus?: HTMLElement;
    get anchor() {
        return this.trigger?.isConnected ? this.trigger : undefined;
    }
    private revision = 0;
    private abort = new AbortController();
    private prepared: unknown;
    private reviewedSink?: ReturnType<typeof this.sink>;
    private readonly waiting = new Set<(value: string) => void>();

    constructor() {
        const destroy = inject(DestroyRef);
        for (const source of this.sources) {
            const stop = source.start?.();
            if (stop) destroy.onDestroy(stop);
        }
        destroy.onDestroy(() => this.close());
    }
    redact(text: string) {
        return this.redactors.reduce((value, redact) => redact(value), text);
    }
    private clean<Value>(value: Value): Value {
        return JSON.parse(
            JSON.stringify(value, (_key, item) => {
                if (typeof item === 'string') return this.redact(item);
                if (typeof Node !== 'undefined' && item instanceof Node) return null;
                return item;
            }) ?? 'null'
        );
    }
    open(trigger?: HTMLElement, draft?: PuiFeedbackDraft) {
        if (this.phase() !== 'idle') return;
        this.trigger = trigger;
        this.returnFocus =
            trigger ?? (document.activeElement instanceof HTMLElement ? document.activeElement : undefined);
        this.abort = new AbortController();
        this.sinkId.set(this.sinks[0]?.id ?? '');
        this.origin.set(draft ? 'agent' : 'user');
        this.form().reset(draft ? this.clean(draft) : { message: '', fields: {} });
        this.consent.set(Object.fromEntries(this.sources.map((source) => [source.id, source.defaultConsent])));
        this.state.set('composing');
    }
    close(restoreFocus = true) {
        this.revision++;
        this.abort.abort();
        this.finish('cancelled');
        this.primary?.close?.();
        this.fallback?.close?.();
        this.state.set('idle');
        this.capturing.set(false);
        this.busy.set(false);
        this.form().reset({ message: '', fields: {} });
        this.snapshot.set(null);
        this.prepared = this.reviewedSink = undefined;
        this.consent.set({});
        this.result.set(null);
        this.selected.set(null);
        this.target.set(undefined);
        this.resetImage();
        const trigger = this.returnFocus;
        this.returnFocus = undefined;
        this.trigger = undefined;
        if (trigger && restoreFocus) requestAnimationFrame(() => trigger.focus({ preventScroll: true }));
    }
    private resetImage() {
        this.screenshot.set(null);
        this.screenshotConsent.set(false);
        this.unavailable.set(false);
    }
    pick() {
        if (!this.editing() || this.capturing()) return;
        this.invalidate();
        this.state.set('picking');
    }
    choose(target?: Element | DOMRect, point?: PointerEvent) {
        if (this.phase() !== 'picking') return;
        if (target) {
            this.target.set(target);
            this.selected.set(
                target instanceof Element ? describeFeedbackElement(target, point) : { rect: target.toJSON() }
            );
            this.consent.update((items) => ({ ...items, element: false }));
            this.resetImage();
        }
        this.state.set('composing');
        if (target && this.primary?.previewOnPick) void this.capture();
    }
    clearSelection() {
        if (!this.editing() || this.capturing()) return;
        this.invalidate();
        this.target.set(undefined);
        this.selected.set(null);
        this.consent.update((items) => ({ ...items, element: false }));
        this.resetImage();
    }
    async capture(fallback = false) {
        if (!this.editing() || this.capturing()) return;
        this.invalidate();
        this.capturing.set(true);
        const revision = ++this.revision;
        this.busy.set(true);
        this.resetImage();
        const provider = fallback ? this.fallback : this.primary;
        let image: Blob | null;
        try {
            image = (await provider?.capture(this.target())) ?? null;
        } catch {
            image = null;
        }
        if (revision !== this.revision) return;
        this.screenshot.set(image);
        this.unavailable.set(!image);
        this.capturing.set(false);
        this.busy.set(false);
    }
    edit() {
        if (!['reviewing', 'failed', 'done'].includes(this.phase())) return;
        this.snapshot.set(null);
        this.result.set(null);
        this.state.set('composing');
    }
    invalidate() {
        if (!this.editing() || this.capturing()) return;
        this.revision++;
        this.snapshot.set(null);
        this.busy.set(false);
        this.state.set('composing');
    }
    async review(image?: () => Promise<Blob | null>) {
        const sink = this.sink();
        if (this.phase() !== 'composing' || this.busy() || !sink || !this.draft().message.trim()) return;
        const revision = ++this.revision;
        this.busy.set(true);
        try {
            const context: Record<string, unknown> = Object.create(null);
            for (const source of this.sources) {
                if (revision !== this.revision) return;
                if (this.consent()[source.id]) context[source.id] = this.clean(await source.collect());
            }
            const blob = image && this.screenshotConsent() ? await image() : this.screenshot();
            if (revision !== this.revision) return;
            if (this.screenshotConsent() && !blob) throw new Error('Practices.Feedback_unavailable');
            const report: PuiFeedbackReport = {
                ...this.clean(this.draft()),
                id: crypto.randomUUID(),
                createdAt: new Date().toISOString(),
                origin: this.origin(),
                context,
                attachments:
                    blob && this.screenshotConsent()
                        ? [{ blob, mime: blob.type, name: 'screenshot.webp', kind: 'screenshot' }]
                        : [],
            };
            if (revision !== this.revision) return;
            const prepared = await sink.prepare?.(report);
            if (revision !== this.revision) return;
            this.prepared = prepared;
            this.reviewedSink = sink;
            this.snapshot.set(report);
            this.state.set('reviewing');
        } catch {
            if (revision === this.revision) this.state.set('failed');
        } finally {
            if (revision === this.revision) this.busy.set(false);
        }
    }
    async submit() {
        const report = this.report();
        if (!report || this.phase() !== 'reviewing' || !this.reviewedSink) return;
        this.state.set('submitting');
        const revision = ++this.revision;
        let result: PuiFeedbackResult;
        try {
            result = await this.reviewedSink.submit(report, { prepared: this.prepared, signal: this.abort.signal });
        } catch {
            result = { status: 'failed' };
        }
        if (revision !== this.revision) return;
        this.result.set(result);
        this.state.set(result.status === 'failed' ? 'failed' : 'done');
        this.finish(result.status);
    }
    waitForConfirmation(signal?: AbortSignal): Promise<string> {
        if (signal?.aborted || !['composing', 'reviewing'].includes(this.phase())) return Promise.resolve('cancelled');
        return new Promise((resolve) => {
            const cancel = () => this.close();
            signal?.addEventListener('abort', cancel, { once: true });
            this.waiting.add((value) => {
                signal?.removeEventListener('abort', cancel);
                resolve(value);
            });
        });
    }
    private finish(status: string) {
        this.waiting.forEach((resolve) => resolve(status));
        this.waiting.clear();
    }
}

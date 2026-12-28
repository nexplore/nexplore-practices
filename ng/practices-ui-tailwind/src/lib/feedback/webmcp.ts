import { DestroyRef, effect, inject, makeEnvironmentProviders, provideAppInitializer, Signal } from '@angular/core';
import { PuiFeedbackController } from './controller';
import { injectLabel } from '../labels/labels';

interface FeedbackTool {
    name: string;
    title: string;
    description: string;
    inputSchema: Record<string, unknown>;
    annotations: Record<string, boolean>;
    execute(input: Record<string, unknown>, client?: { signal?: AbortSignal }): Promise<string>;
}
interface FeedbackModelContext {
    registerTool(tool: FeedbackTool, options: { signal: AbortSignal }): void;
}
export function feedbackModelContext(): FeedbackModelContext | undefined {
    if (typeof document === 'undefined' || !globalThis.isSecureContext) return undefined;
    const current = (document as Document & { modelContext?: FeedbackModelContext }).modelContext;
    return current ?? (navigator as Navigator & { modelContext?: FeedbackModelContext }).modelContext;
}
export function registerFeedbackTools(
    context: FeedbackModelContext,
    controller: PuiFeedbackController,
    label: (key: string) => string
) {
    const abort = new AbortController();
    const empty = { type: 'object', properties: {}, additionalProperties: false };
    const tools: FeedbackTool[] = [
        {
            name: 'feedback_get_context',
            title: label('Practices.Feedback_include'),
            description: label('Practices.Feedback_readTool'),
            inputSchema: empty,
            annotations: { readOnlyHint: true, untrustedContentHint: true },
            async execute() {
                return controller.redact(
                    JSON.stringify(controller.phase() === 'reviewing' ? controller.report()?.context : {})
                );
            },
        },
        {
            name: 'feedback_draft',
            title: label('Practices.Feedback_title'),
            description: label('Practices.Feedback_draftTool'),
            inputSchema: {
                ...empty,
                properties: { message: { type: 'string' }, fields: { type: 'object' } },
                required: ['message'],
            },
            annotations: { untrustedContentHint: true },
            async execute(input, client) {
                if (controller.phase() !== 'idle' || abort.signal.aborted || client?.signal?.aborted)
                    return 'cancelled';
                const message = input?.['message'];
                if (typeof message !== 'string') return 'cancelled';
                const fields = input['fields'];
                if (fields !== undefined && (!fields || typeof fields !== 'object' || Array.isArray(fields)))
                    return 'cancelled';
                controller.open(undefined, {
                    message,
                    fields: (fields ?? {}) as Record<string, unknown>,
                });
                return 'drafted';
            },
        },
        {
            name: 'feedback_submit',
            title: label('Practices.Feedback_confirm'),
            description: label('Practices.Feedback_submitTool'),
            inputSchema: empty,
            annotations: { consequentialHint: true, untrustedContentHint: true },
            async execute(_input, client) {
                if (controller.origin() !== 'agent' || abort.signal.aborted) return 'cancelled';
                const cancel = () => controller.close();
                abort.signal.addEventListener('abort', cancel, { once: true });
                try {
                    return await controller.waitForConfirmation(client?.signal);
                } finally {
                    abort.signal.removeEventListener('abort', cancel);
                }
            },
        },
    ];
    try {
        for (const tool of tools) context.registerTool(tool, { signal: abort.signal });
    } catch {
        abort.abort();
    }
    return () => abort.abort();
}
export function provideFeedbackWebMcp(enabled?: Signal<boolean>) {
    return makeEnvironmentProviders([
        provideAppInitializer(() => {
            const controller = inject(PuiFeedbackController, { optional: true });
            if (!controller) return;
            const label = injectLabel();
            const destroy = inject(DestroyRef);
            const registration = effect((cleanup) => {
                if (enabled && !enabled()) return;
                const context = feedbackModelContext();
                if (context?.registerTool) cleanup(registerFeedbackTools(context, controller, label));
            });
            destroy.onDestroy(() => registration.destroy());
        }),
    ]);
}

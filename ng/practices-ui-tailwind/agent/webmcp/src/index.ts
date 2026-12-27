import {
    DestroyRef,
    DOCUMENT,
    effect,
    inject,
    makeEnvironmentProviders,
    provideAppInitializer,
    Signal,
} from '@angular/core';
import {
    injectLabel,
    isReadOnlyAction,
    PuiAction,
    PuiActionRegistry,
    PuiWebMcpContext,
    registerWebMcpTool,
} from '@nexplore/practices-ui-tailwind';

export interface PuiWebMcpOptions {
    readonly enabled?: boolean | Signal<boolean>;
}

export function webMcpContext(doc: Document): PuiWebMcpContext | undefined {
    try {
        if (!('modelContext' in doc)) return;
        const context = doc.modelContext as PuiWebMcpContext | undefined;
        return typeof context?.registerTool === 'function' ? context : undefined;
    } catch {
        return;
    }
}

export function providePuiWebMcp({ enabled = false }: PuiWebMcpOptions = {}) {
    return makeEnvironmentProviders([
        provideAppInitializer(() => {
            const context = webMcpContext(inject(DOCUMENT));
            if (!context || !enabled) return;
            const registry = inject(PuiActionRegistry);
            const label = injectLabel();
            const registered = new Map<PuiAction, { stop: () => void; title: string }>();
            inject(DestroyRef).onDestroy(() => registered.forEach((item) => item.stop()));
            effect(() => {
                const visible = (typeof enabled === 'boolean' ? enabled : enabled())
                    ? registry.forSurface('webmcp')
                    : [];
                for (const [action, item] of registered) {
                    if (!visible.includes(action) || label(action.title) !== item.title) {
                        item.stop();
                        registered.delete(action);
                    }
                }
                for (const action of visible) {
                    if (registered.has(action) || !action.run) continue;
                    const lifetime = new AbortController();
                    try {
                        const title = label(action.title);
                        const inputSchema = action.input
                            ? action.input['~standard'].jsonSchema?.input({ target: 'draft-2020-12' })
                            : { type: 'object', properties: {}, additionalProperties: false };
                        if (!inputSchema) continue;
                        const stop = registerWebMcpTool(
                            context,
                            {
                                name: action.id,
                                title,
                                description: action.description ? label(action.description) : title,
                                inputSchema,
                                annotations: {
                                    readOnlyHint: isReadOnlyAction(action.annotations),
                                    consequentialHint: !isReadOnlyAction(action.annotations),
                                    untrustedContentHint: true,
                                },
                                async execute(input, client) {
                                    const signal = client?.signal
                                        ? AbortSignal.any([lifetime.signal, client.signal])
                                        : lifetime.signal;
                                    if (
                                        !action.input &&
                                        (!input ||
                                            typeof input !== 'object' ||
                                            Array.isArray(input) ||
                                            Object.keys(input).length)
                                    )
                                        throw new TypeError('Expected empty input');
                                    const result = await registry.execute(action, 'agent-webmcp', input, signal);
                                    return JSON.stringify(result ?? null);
                                },
                            },
                            lifetime
                        );
                        registered.set(action, { stop, title });
                    } catch {
                        lifetime.abort();
                    }
                }
            });
        }),
    ]);
}

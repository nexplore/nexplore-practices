import {
    computed,
    DestroyRef,
    Directive,
    DOCUMENT,
    effect,
    inject,
    Injectable,
    InjectionToken,
    input,
    makeEnvironmentProviders,
    provideAppInitializer,
    resource,
    signal,
    untracked,
} from '@angular/core';
import { FORM_FIELD } from '@angular/forms/signals';
import type { App, McpUiHostContext } from '@modelcontextprotocol/ext-apps';
import type { CallToolResult } from '@modelcontextprotocol/client';
import type { PuiStandardSchemaV1 } from '@nexplore/practices-ui-tailwind';
import { validateToolValue, type PuiToolViewData } from '@nexplore/practices-ui-tailwind/agent';
import { z } from 'zod';
import { applyMcpTheme } from './theme';

export * from './theme';

/** A host refusal is distinct from a server or transport error. */
export class PuiMcpToolDeclined extends Error {
    static readonly metadata = 'practices-ui/approval';
    constructor() {
        super('Host declined the tool request');
    }
}

export interface PuiMcpAppOptions {
    readonly name: string;
    readonly version: string;
    readonly webMcpBridge: false;
}
const toolArguments = z.record(z.string(), z.json());
const options = new InjectionToken<PuiMcpAppOptions>('PUI_MCP_APP_OPTIONS');

@Injectable()
export class PuiMcpAppBridge {
    private readonly doc = inject(DOCUMENT);
    private readonly config = inject(options);
    private readonly destroy = inject(DestroyRef);
    private readonly ready = signal(false);
    private readonly args = signal<Record<string, unknown>>({});
    private readonly result = signal<CallToolResult | undefined>(undefined);
    private readonly context = signal<McpUiHostContext>({});
    private readonly failure = signal<unknown>(undefined);
    private readonly stop = new AbortController();
    private app?: App;
    readonly connected = this.ready.asReadonly();
    readonly toolInput = this.args.asReadonly();
    readonly toolResult = this.result.asReadonly();
    readonly hostContext = this.context.asReadonly();
    readonly theme = computed(() => this.context().theme);
    readonly displayMode = computed(() => this.context().displayMode ?? 'inline');
    readonly locale = computed(() => this.context().locale);
    readonly error = this.failure.asReadonly();

    constructor() {
        effect(() => applyMcpTheme(this.doc.documentElement, this.hostContext()));
        this.destroy.onDestroy(() => {
            this.stop.abort();
            this.ready.set(false);
            void this.app?.close();
        });
    }

    async connect() {
        try {
            const { App } = await import('@modelcontextprotocol/ext-apps');
            if (this.destroy.destroyed || this.app) return;
            const { name, version } = this.config;
            const app = (this.app = new App({ name, version }, {}, { webMcpBridge: false, autoResize: true }));
            app.ontoolinput = ({ arguments: args }) => {
                const parsed = toolArguments.safeParse(args ?? {});
                this.result.set(undefined);
                this.args.set(parsed.success ? parsed.data : {});
                this.failure.set(parsed.success ? undefined : new TypeError('Invalid tool input'));
            };
            app.ontoolresult = (result) => this.result.set(result);
            app.ontoolcancelled = () => {
                this.result.set(undefined);
                this.failure.set(new DOMException('Tool cancelled', 'AbortError'));
            };
            app.onhostcontextchanged = (changes) => this.context.update((previous) => ({ ...previous, ...changes }));
            app.onteardown = async () => {
                this.stop.abort();
                this.ready.set(false);
                return {};
            };
            app.onclose = () => this.ready.set(false);
            await app.connect(undefined, { signal: this.stop.signal });
            if (this.stop.signal.aborted) return;
            this.context.set(app.getHostContext() ?? {});
            this.ready.set(true);
        } catch (error) {
            this.failure.set(error);
        }
    }

    /** Key events stay inside the sandbox. Ask the host to return an enlarged view to the conversation. */
    async requestInline(): Promise<boolean> {
        if (
            !this.app ||
            !this.connected() ||
            this.displayMode() !== 'fullscreen' ||
            !this.hostContext().availableDisplayModes?.includes('inline')
        )
            return false;
        try {
            const result = await this.app.requestDisplayMode({ mode: 'inline' }, { signal: this.stop.signal });
            return result.mode === 'inline';
        } catch {
            return false;
        }
    }

    async callTool(name: string, args: Record<string, unknown>, signal?: AbortSignal): Promise<CallToolResult> {
        if (!this.app || !this.connected()) throw new Error('MCP host is disconnected');
        const result = await this.app.callServerTool(
            { name, arguments: args },
            {
                signal: signal ? AbortSignal.any([signal, this.stop.signal]) : this.stop.signal,
            }
        );
        if (result.isError && result._meta?.[PuiMcpToolDeclined.metadata] === 'declined')
            throw new PuiMcpToolDeclined();
        if (result.isError) throw new Error('Host tool failed');
        return result;
    }
}

export function provideMcpAppBridge(config: PuiMcpAppOptions) {
    return makeEnvironmentProviders([
        { provide: options, useValue: config },
        PuiMcpAppBridge,
        provideAppInitializer(() => {
            void inject(PuiMcpAppBridge).connect();
        }),
    ]);
}

/** Bind a routed component to the tool's schemas. Host messages are untrusted even for local tools. */
export function injectPuiToolView<I, R>(
    inputSchema: PuiStandardSchemaV1<I>,
    outputSchema: PuiStandardSchemaV1<R> | ((value: unknown) => value is R)
): PuiToolViewData<I, R> {
    const bridge = inject(PuiMcpAppBridge);
    const data = resource({
        params: () => {
            const result = bridge.toolResult();
            return result && { input: bridge.toolInput(), result };
        },
        loader: async ({ params, abortSignal }) => {
            if (params.result.isError) throw new TypeError('Tool request failed');
            const input = await validateToolValue(inputSchema, params.input);
            abortSignal.throwIfAborted();
            const result = params.result.structuredContent;
            if ('~standard' in outputSchema) return { input, result: await validateToolValue(outputSchema, result) };
            if (!outputSchema(result)) throw new TypeError('Invalid tool result');
            return { input, result };
        },
    });
    return {
        value: computed(() => (data.hasValue() ? data.value() : undefined)),
        invalid: computed(() => data.status() === 'error'),
    };
}

@Directive({
    selector: '[formField][puiToolPrefill]',
    host: { class: 'pui-tool-prefill', '[attr.data-origin]': "prefilled() ? 'agent' : null" },
})
export class PuiToolPrefillDirective {
    readonly key = input.required<string>({ alias: 'puiToolPrefill' });
    private readonly bridge = inject(PuiMcpAppBridge);
    private readonly binding = inject(FORM_FIELD, { self: true });
    private readonly filled = signal(false);
    protected readonly prefilled = computed(() => this.filled() && !this.binding.state().dirty());

    constructor() {
        effect(() => {
            const args = this.bridge.toolInput();
            const key = this.key();
            const state = this.binding.state();
            if (state.dirty() || state.disabled() || !Object.prototype.hasOwnProperty.call(args, key)) return;
            const value = args[key];
            const current = untracked(state.value);
            if (
                !['number', 'string', 'boolean'].includes(typeof value) ||
                (current != null && typeof value !== typeof current)
            )
                return;
            state.value.set(value);
            this.filled.set(true);
        });
    }
}

import { signal } from '@angular/core';
import type { CallToolResult, Client, Tool } from '@modelcontextprotocol/client';
import type { PuiActionAnnotations, PuiChatTool, PuiChatToolSource } from '@nexplore/practices-ui-tailwind';

const resourceType = 'text/html;profile=mcp-app';

export interface PuiMcpChatOptions {
    readonly url: URL;
    /** Narrow the server's model-visible catalog. Cannot grant visibility. */
    readonly modelTools?: readonly string[];
    /** Explicit, per-view grants to app-only tools. Defaults to no access. */
    readonly viewTools?: Readonly<Record<string, readonly string[]>>;
}

type Connection = Pick<Client, 'listTools' | 'callTool' | 'readResource'>;
function object(value: unknown): value is Record<string, unknown> {
    return !!value && typeof value === 'object' && !Array.isArray(value);
}
function ui(meta: unknown) {
    const value = object(meta) ? meta['ui'] : undefined;
    return object(value) ? value : undefined;
}
function visibility(tool: Tool) {
    const meta = tool._meta;
    const item = ui(meta);
    if (meta?.['ui'] !== undefined && !item) return [];
    const roles = item?.['visibility'];
    if (roles === undefined) return ['model', 'app'];
    if (!Array.isArray(roles) || !roles.every((role) => role === 'model' || role === 'app')) return [];
    return roles;
}
function annotations(tool: Tool): PuiActionAnnotations | undefined {
    if (!tool.annotations) return undefined;
    const { readOnlyHint, destructiveHint, idempotentHint, openWorldHint } = tool.annotations;
    const extra: Record<string, unknown> = tool.annotations;
    return {
        readOnlyHint,
        destructiveHint,
        idempotentHint,
        openWorldHint,
        consequentialHint: extra['consequentialHint'] === true,
    };
}

/** Strip metadata, binary content and embedded resources at the transport boundary. */
function publicResult(result: CallToolResult): CallToolResult {
    return {
        content: result.content.flatMap((block) =>
            block.type === 'text' ? [{ type: 'text' as const, text: block.text }] : []
        ),
        structuredContent: result.structuredContent,
        isError: !!result.isError,
    };
}

export interface PuiMcpViewResource {
    readonly html: string;
    readonly resourceDomains: readonly string[];
    readonly baseUriDomains: readonly string[];
}
export interface PuiMcpAppView {
    readonly uri: string;
    readonly tool: string;
    readonly input: Record<string, unknown>;
    readonly result: CallToolResult;
    readonly appTools: readonly string[];
    load(signal: AbortSignal): Promise<PuiMcpViewResource>;
    call(name: string, args: Record<string, unknown>, signal: AbortSignal): Promise<CallToolResult>;
}

const views = new WeakSet<PuiMcpAppView>();
/** A server result cannot manufacture a host-side view by including a lookalike object. */
export function puiMcpView(value: unknown): PuiMcpAppView | undefined {
    if (value && typeof value === 'object' && views.has(value as PuiMcpAppView)) return value as PuiMcpAppView;
    return undefined;
}

function domains(csp: unknown, key: string) {
    const value = object(csp) ? csp[key] : undefined;
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

function viewFor(
    client: Connection,
    lifetime: AbortSignal,
    tool: Tool,
    input: Record<string, unknown>,
    result: CallToolResult,
    appTools: readonly string[]
): PuiMcpAppView | undefined {
    const uri = ui(tool._meta)?.['resourceUri'] ?? tool._meta?.['ui/resourceUri'];
    if (typeof uri !== 'string' || !/^ui:\/\/[^\s]+$/.test(uri) || result.isError) return;
    const view: PuiMcpAppView = {
        uri,
        tool: tool.name,
        input,
        result,
        appTools: Object.freeze([...appTools]),
        async load(stop) {
            const signal = AbortSignal.any([stop, lifetime]);
            signal.throwIfAborted();
            const resource = await client.readResource({ uri }, { signal });
            signal.throwIfAborted();
            const [item] = resource.contents;
            if (
                resource.contents.length !== 1 ||
                item.uri !== uri ||
                item.mimeType !== resourceType ||
                !('text' in item) ||
                typeof item.text !== 'string' ||
                !item.text ||
                item.text.length > 4 * 1024 * 1024
            )
                throw new TypeError('Invalid MCP app resource');
            const csp = ui(item._meta)?.['csp'];
            return {
                html: item.text,
                resourceDomains: domains(csp, 'resourceDomains'),
                baseUriDomains: domains(csp, 'baseUriDomains'),
            };
        },
        async call(name, args, stop) {
            const signal = AbortSignal.any([stop, lifetime]);
            signal.throwIfAborted();
            if (!appTools.includes(name)) throw new Error('Tool unavailable to this view');
            return publicResult(await client.callTool({ name, arguments: args }, { signal }));
        },
    };
    views.add(view);
    return Object.freeze(view);
}

/** Map an already connected MCP client. The caller owns the connection lifetime. */
export async function discoverPuiMcpTools(
    client: Connection,
    options: Omit<PuiMcpChatOptions, 'url'>,
    lifetime: AbortSignal
) {
    const found = new Map<string, Tool>();
    const seen = new Set<string>();
    let cursor: string | undefined;
    do {
        lifetime.throwIfAborted();
        const page = await client.listTools(cursor ? { cursor } : undefined, { signal: lifetime });
        for (const tool of page.tools) {
            if (found.has(tool.name)) throw new Error('Duplicate MCP tool');
            found.set(tool.name, tool);
        }
        cursor = page.nextCursor;
        if (cursor) {
            if (seen.has(cursor) || seen.size >= 100) throw new Error('Invalid MCP tool pagination');
            seen.add(cursor);
        }
    } while (cursor);
    const tools: PuiChatTool[] = [];
    for (const tool of found.values()) {
        if (
            !visibility(tool).includes('model') ||
            tool.name.endsWith('.commit') ||
            (options.modelTools && !options.modelTools.includes(tool.name))
        )
            continue;
        const grants = options.viewTools?.[tool.name];
        const allowed = Array.isArray(grants)
            ? grants.filter((name: string) => {
                  const app = found.get(name);
                  if (!app) return false;
                  const roles = visibility(app);
                  return roles.includes('app') && !roles.includes('model');
              })
            : [];
        tools.push({
            name: tool.name,
            description: tool.description ?? tool.title ?? tool.name,
            inputSchema: tool.inputSchema,
            annotations: annotations(tool),
            async execute(input, stop) {
                const signal = AbortSignal.any([stop, lifetime]);
                signal.throwIfAborted();
                const result = publicResult(await client.callTool({ name: tool.name, arguments: input }, { signal }));
                signal.throwIfAborted();
                const data =
                    result.structuredContent ?? result.content.map((c) => (c.type === 'text' ? c.text : '')).join('\n');
                return { data, isError: result.isError, view: viewFor(client, lifetime, tool, input, result, allowed) };
            },
        });
    }
    return tools;
}

/** A single Streamable HTTP connection owned by the host, never by a view or a model. */
export class PuiMcpChatSource implements PuiChatToolSource {
    private client?: Client;
    private connection?: AbortController;
    private readonly list = signal<readonly PuiChatTool[]>([]);
    private readonly ready = signal(false);
    readonly tools = this.list.asReadonly();
    readonly connected = this.ready.asReadonly();

    constructor(private readonly options: PuiMcpChatOptions) {}
    async connect() {
        if (this.connection) throw new Error('MCP connection already started');
        const lifetime = (this.connection = new AbortController());
        const { signal } = lifetime;
        try {
            const { Client, StreamableHTTPClientTransport } = await import('@modelcontextprotocol/client');
            signal.throwIfAborted();
            const client = (this.client = new Client(
                { name: 'Chat host', version: '1.0.0' },
                {
                    capabilities: { extensions: { 'io.modelcontextprotocol/ui': { mimeTypes: [resourceType] } } },
                }
            ));
            client.onclose = () => {
                if (this.connection === lifetime) this.clear();
            };
            await client.connect(
                new StreamableHTTPClientTransport(this.options.url, { requestInit: { credentials: 'omit' } }),
                { signal }
            );
            const tools = await discoverPuiMcpTools(client, this.options, signal);
            signal.throwIfAborted();
            this.list.set(tools);
            this.ready.set(true);
        } catch (error) {
            if (this.connection === lifetime) await this.close();
            throw error;
        }
    }
    private clear() {
        this.connection?.abort();
        this.connection = undefined;
        this.client = undefined;
        this.ready.set(false);
        this.list.set([]);
    }
    async close() {
        const client = this.client;
        this.clear();
        await client?.close();
    }
}

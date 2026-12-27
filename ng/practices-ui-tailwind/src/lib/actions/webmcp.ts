export interface PuiWebMcpTool {
    name: string;
    title: string;
    description: string;
    inputSchema: Record<string, unknown>;
    annotations: Record<string, boolean>;
    execute(input: Record<string, unknown>, client?: { signal?: AbortSignal }): Promise<string>;
}

export interface PuiWebMcpContext {
    registerTool(tool: PuiWebMcpTool, options: { signal: AbortSignal }): void | Promise<void>;
}

/** Both a synchronous registration error and a rejected registration end the same lifetime. */
export function registerWebMcpTool(context: PuiWebMcpContext, tool: PuiWebMcpTool, lifetime = new AbortController()) {
    const stop = () => lifetime.abort();
    if (!lifetime.signal.aborted) {
        try {
            void Promise.resolve(context.registerTool(tool, { signal: lifetime.signal })).catch(stop);
        } catch {
            stop();
        }
    }
    return stop;
}

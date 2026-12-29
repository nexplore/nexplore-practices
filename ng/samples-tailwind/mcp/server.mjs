import { readFileSync } from 'node:fs';
import { McpServer } from '@modelcontextprotocol/server';
import { registerAppResource, registerAppTool, RESOURCE_MIME_TYPE } from '@modelcontextprotocol/ext-apps/server';
import { z } from 'zod';

export const origin = 'http://localhost:3001';
export const sandbox = 'http://localhost:3002';
const basicPort = Number(process.env.PUI_BASIC_HOST_PORT ?? 8080);
if (!Number.isInteger(basicPort) || basicPort < 1 || basicPort > 65535 || [3001, 3002, 8081].includes(basicPort))
    throw new Error('Set PUI_BASIC_HOST_PORT to a separate local port.');
export const basicHost = 'http://localhost:' + basicPort;
export const basicSandbox = 'http://localhost:8081';
const dist = new URL('../../dist/mcp-app/', import.meta.url);

const { registerTools, guideRegistry } = await import(new URL('tools.mjs', dist));
// The guide and the downloadable registry share one generated snapshot of the public Angular API.
const registry = guideRegistry.parse(
    JSON.parse(readFileSync(new URL('../agent-registry/components.json', dist), 'utf8'))
);
const { PUI_CHANGE_SET_SCHEMA, isPuiChangeSet } = await import(new URL('change-set.mjs', dist));
const proposalSchema = z.fromJSONSchema(PUI_CHANGE_SET_SCHEMA);
const packages = {
    hosted: readFileSync(new URL('hosted/browser/index.html', dist), 'utf8'),
    single: readFileSync(new URL('single.html', dist), 'utf8'),
};
export const localAccess = Object.freeze({ read: true, simulate: true });

/** The transport selects the principal. A tool argument or visibility hint can never grant access. */
export function practicesServer(mode, access) {
    const html = packages[mode];
    if (!html || !access?.read) throw new Error('Guide unavailable');
    const server = new McpServer({ name: 'Practices UI ' + mode, version: '1.0.0' });
    const csp = mode === 'hosted' ? { resourceDomains: [origin], baseUriDomains: [origin] } : {};
    registerTools((tool, { resourceUri, commit }) => {
        if (tool.when && !tool.when()) return;
        const ui = resourceUri ? { resourceUri } : {};
        registerAppTool(
            server,
            tool.name,
            {
                title: tool.title,
                description: tool.description,
                inputSchema: tool.input,
                outputSchema: commit ? proposalSchema : tool.output,
                annotations: tool.annotations,
                _meta: { ui },
            },
            async (input, { mcpReq: { signal } }) => {
                const proposal = await tool.run(input, { signal, origin: 'agent-mcp', registry });
                if (commit && !isPuiChangeSet(proposal)) throw new Error('Invalid proposal');
                return {
                    content: [{ type: 'text', text: JSON.stringify(proposal) }],
                    structuredContent: proposal,
                };
            }
        );
        if (commit) {
            registerAppTool(
                server,
                commit.name,
                {
                    description: 'Apply the rows selected in the review to a temporary inventory copy.',
                    inputSchema: z.strictObject({ input: tool.input, ids: z.array(z.string().min(1)).min(1).max(100) }),
                    annotations: { readOnlyHint: false, openWorldHint: false },
                    _meta: commit._meta,
                },
                async ({ input, ids }, { mcpReq: { signal } }) => {
                    if (!access.simulate) throw new Error('Missing permission to simulate publication');
                    // Rebuild the allowed set from the authenticated scope. Never trust a diff supplied by a client.
                    const expected = await tool.run(input, { signal, origin: 'agent-mcp' });
                    if (!isPuiChangeSet(expected)) throw new Error('Invalid proposal');
                    const allowed = new Set(expected.rows.map((row) => row.id));
                    if (new Set(ids).size !== ids.length || !ids.every((id) => allowed.has(id)))
                        throw new Error('Invalid selection');
                    const results = await tool.commit(input, ids, { signal, origin: 'agent-mcp' });
                    return { content: [{ type: 'text', text: 'Simulation complete' }], structuredContent: { results } };
                }
            );
        }
        if (resourceUri)
            registerAppResource(server, tool.name, resourceUri, { _meta: { ui: { csp } } }, async () => ({
                contents: [
                    {
                        uri: resourceUri,
                        mimeType: RESOURCE_MIME_TYPE,
                        text: html.replace(
                            /(<meta name="tool-view" content=")"/,
                            (_, start) => start + tool.name + '"'
                        ),
                        _meta: { ui: { csp } },
                    },
                ],
            }));
    });
    return server;
}

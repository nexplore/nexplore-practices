import type { Client, Tool } from '@modelcontextprotocol/client';
import { expect, it, jest } from '@jest/globals';
import { discoverPuiMcpTools, puiMcpView } from './index';

const uri = 'ui://inventory/products.html';
const listed: Tool = {
    name: 'products',
    description: 'Products',
    inputSchema: { type: 'object' },
    annotations: { readOnlyHint: true },
    _meta: { ui: { resourceUri: uri } },
};
const hidden: Tool = { ...listed, name: 'products.commit', _meta: { ui: { visibility: ['app'] } } };
const lifetime = new AbortController();
function mockClient() {
    return {
        listTools: jest.fn<Client['listTools']>().mockResolvedValue({ tools: [listed, hidden] }),
        callTool: jest.fn<Client['callTool']>().mockResolvedValue({
            content: [
                { type: 'text', text: 'Untrusted', _meta: { hidden: 'private' } },
                { type: 'image', mimeType: 'image/png', data: 'AAA=' },
            ],
            _meta: { hidden: 'private' },
            structuredContent: { items: ['Paper'] },
        }),
        readResource: jest.fn<Client['readResource']>().mockResolvedValue({
            contents: [
                {
                    uri,
                    mimeType: 'text/html;profile=mcp-app',
                    text: '<p>Paper</p>',
                    _meta: { ui: { csp: { resourceDomains: ['https://example.org'] } } },
                },
            ],
        }),
    };
}

it('paginates tools, drops malformed visibility and app-only tools, and passes only data to the model', async () => {
    const client = mockClient();
    client.listTools.mockResolvedValueOnce({
        tools: [
            { ...listed, name: 'hidden', _meta: { ui: { visibility: [] } } },
            { ...listed, name: 'bad', _meta: { ui: { visibility: 'model' } } },
            { ...listed, name: 'unknown.commit', _meta: {} },
            { ...listed, name: 'write', annotations: undefined, _meta: { ui: { visibility: ['model'] } } },
        ],
        nextCursor: 'next',
    });
    const tools = await discoverPuiMcpTools(client, {}, lifetime.signal);
    expect(tools.map((t) => t.name)).toEqual(['write', 'products']);
    expect(tools[0].annotations).toBeUndefined();
    expect(tools[1].annotations?.readOnlyHint).toBe(true);
    const result = await tools[1].execute({}, lifetime.signal);
    expect(result.data).toEqual({ items: ['Paper'] });
    const view = puiMcpView(result.view);
    expect(view?.result.content).toEqual([{ type: 'text', text: 'Untrusted' }]);
    expect(view?.result).not.toHaveProperty('_meta');
    expect(puiMcpView({ ...view })).toBeUndefined();
    expect(view?.appTools).toEqual([]);
    await expect(view?.call('products.commit', {}, lifetime.signal)).rejects.toThrow();
});

it('requires a matching resource, narrow app grants and a live session', async () => {
    const client = mockClient();
    const stop = new AbortController();
    const [tool] = await discoverPuiMcpTools(
        client,
        { modelTools: ['products', 'products.commit'], viewTools: { products: ['products.commit', 'products'] } },
        stop.signal
    );
    const view = puiMcpView((await tool.execute({ query: 'book' }, stop.signal)).view);
    expect(view?.appTools).toEqual(['products.commit']);
    const resource = await view?.load(lifetime.signal);
    expect(resource).toEqual({ html: '<p>Paper</p>', resourceDomains: ['https://example.org'], baseUriDomains: [] });
    client.readResource.mockResolvedValueOnce({
        contents: [{ uri: 'ui://other', mimeType: 'text/html;profile=mcp-app', text: 'other' }],
    });
    await expect(view?.load(lifetime.signal)).rejects.toThrow();
    await view?.call('products.commit', { ids: ['1'] }, lifetime.signal);
    expect(client.callTool).toHaveBeenCalledTimes(2);
    stop.abort();
    await expect(view?.call('products.commit', {}, lifetime.signal)).rejects.toMatchObject({ name: 'AbortError' });
    await expect(tool.execute({}, lifetime.signal)).rejects.toMatchObject({ name: 'AbortError' });
});

it('rejects duplicate tool names and suppresses error views', async () => {
    const client = mockClient();
    client.listTools.mockResolvedValueOnce({ tools: [listed, listed] });
    await expect(discoverPuiMcpTools(client, {}, lifetime.signal)).rejects.toThrow('Duplicate');
    client.callTool.mockResolvedValueOnce({ isError: true, content: [{ type: 'text', text: 'Unavailable' }] });
    const [tool] = await discoverPuiMcpTools(client, {}, lifetime.signal);
    const result = await tool.execute({}, lifetime.signal);
    expect(result.view).toBeUndefined();
    expect(result.data).toBe('Unavailable');
    expect(result.isError).toBe(true);
});

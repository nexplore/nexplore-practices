import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { RESOURCE_MIME_TYPE } from '@modelcontextprotocol/ext-apps/server';
import { allowedRequest, localServers } from './http.mjs';
import { basicHost, basicSandbox, inventoryServer, origin, sandbox } from './server.mjs';

const { app, isolated } = localServers();
const endpoint = new URL('/mcp', origin);
const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const definitions = read('../src/app/agent/generated/agent-manifest.json').tools;

before(async () => {
    for (const [server, url] of [
        [app, origin],
        [isolated, sandbox],
    ]) {
        server.listen(Number(new URL(url).port), '127.0.0.1');
        await once(server, 'listening');
    }
});
after(async () => {
    for (const server of [app, isolated]) {
        if (!server.listening) continue;
        const closed = once(server, 'close');
        server.close();
        server.closeAllConnections();
        await closed;
    }
});

async function connect(transport, verify) {
    const client = new Client({ name: 'inventory-test', version: '1.0.0' });
    try {
        await client.connect(transport);
        await verify(client);
    } finally {
        await client.close();
    }
}

test('rejects unknown hosts, cross-origin requests and unauthenticated access', async () => {
    assert.throws(() => inventoryServer('hosted', { read: false }));
    assert.equal(allowedRequest({ headers: { host: 'other.example:3001' } }, origin, [basicHost]), false);
    for (const value of ['https://other.example', 'null', sandbox]) {
        const response = await fetch(endpoint, { method: 'OPTIONS', headers: { Origin: value } });
        assert.equal(response.status, 403);
        assert.equal(response.headers.has('access-control-allow-origin'), false);
    }
    const allowed = await fetch(endpoint, { method: 'OPTIONS', headers: { Origin: basicHost } });
    assert.equal(allowed.status, 204);
    assert.equal(allowed.headers.get('access-control-allow-origin'), basicHost);
    assert.equal((await fetch(endpoint)).status, 405);
    assert.equal((await fetch(endpoint, { method: 'POST', body: 'text' })).status, 415);
    const proxy = await fetch(sandbox + '/sandbox.html');
    assert.equal(proxy.status, 200);
    assert.ok(proxy.headers.get('content-security-policy').includes('frame-ancestors ' + origin));
    assert.equal((await fetch(sandbox + '/mcp')).status, 404);
    assert.equal((await fetch(origin + '/mcp-assets/unknown', { headers: { Origin: 'null' } })).status, 403);
    assert.equal((await fetch(origin + '/', { headers: { Origin: 'null' } })).status, 403);
    assert.match(await proxy.text(), /sandbox="allow-scripts"/);
    assert.equal((await fetch(sandbox + '/index.html')).status, 404);
});

for (const mode of ['hosted', 'single']) {
    test(mode + ' serves the registered tool view, input schema and isolated, lazy assets', async () => {
        const url = mode === 'hosted' ? endpoint : new URL('/mcp-single', origin);
        await connect(new StreamableHTTPClientTransport(url), async (client) => {
            const { tools } = await client.listTools();
            assert.deepEqual(tools.map((tool) => tool.name).sort(), [
                'inventory_list',
                'inventory_publish',
                'inventory_publish.commit',
            ]);
            assert.deepEqual(tools.find((t) => t.name.endsWith('.commit'))._meta.ui.visibility, ['app']);
            const { resources } = await client.listResources();
            for (const definition of definitions) {
                const tool = tools.find((item) => item.name === definition.name);
                assert.equal(
                    tool.inputSchema.properties.query.maxLength,
                    definition.inputSchema.properties.query.maxLength
                );
                const uri = tool._meta.ui.resourceUri;
                assert.ok(resources.some((resource) => resource.uri === uri));
                const {
                    contents: [item],
                } = await client.readResource({ uri });
                assert.equal(item.mimeType, RESOURCE_MIME_TYPE);
                assert.ok(item.text.includes('name="tool-view" content="' + definition.name + '"'));
                assert.match(item.text, /<app-inventory>/);
                const markup = item.text.replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, '$1</script>');
                if (mode === 'single') {
                    assert.doesNotMatch(markup, /<(script[^>]*src|link[^>]*href|base[^>]*href)=/i);
                    assert.match(markup, /<style>/i);
                } else {
                    assert.deepEqual(item._meta.ui.csp.resourceDomains, [origin]);
                    assert.deepEqual(item._meta.ui.csp.baseUriDomains, [origin]);
                    const base = markup.match(/<base href="([^"]+)"/)[1];
                    assert.equal(base, origin + '/mcp-assets/');
                    const script = markup.match(/<script[^>]*src="([^"]+)"/)[1];
                    for (const from of [sandbox, basicSandbox, 'null']) {
                        const asset = await fetch(new URL(script, base), { headers: { Origin: from } });
                        assert.equal(asset.status, 200);
                        assert.equal(asset.headers.get('access-control-allow-origin'), from);
                        assert.match(asset.headers.get('content-type'), /javascript/);
                        await asset.body.cancel();
                    }
                }
            }
        });
    });
}

test('simulates selected rows only, rejects forged IDs and forgets changes between calls', async () => {
    await connect(new StreamableHTTPClientTransport(endpoint), async (client) => {
        const call = (name, args = {}) => client.callTool({ name, arguments: args });
        const first = await call('inventory_list');
        assert.equal(first.structuredContent.items.length, 24);
        const proposed = await call('inventory_publish');
        const { version, rows } = proposed.structuredContent;
        assert.equal(version, 1);
        assert.equal(rows.length, 24);
        const commit = (ids, input = {}) => call('inventory_publish.commit', { input, ids });
        const { results } = (await commit(rows.map((row) => row.id))).structuredContent;
        const failures = results.filter((item) => item.status === 'failed');
        assert.equal(failures.length, 1);
        const id = failures[0].id;
        assert.deepEqual((await commit([id])).structuredContent.results, [{ id, status: 'applied' }]);
        for (const attempt of [
            () => commit([id], { query: 'notebook' }),
            () => commit([id, id]),
            () => call('inventory_list', { query: 'x'.repeat(41) }),
        ]) {
            const error = await attempt().then(
                (result) => result.isError,
                () => true
            );
            assert.equal(error, true);
        }
        assert.deepEqual((await call('inventory_list')).structuredContent, first.structuredContent);
    });
});

test('stdio exposes the same filtered inventory without a browser', async () => {
    await connect(
        new StdioClientTransport({
            command: process.execPath,
            args: [fileURLToPath(new URL('./stdio.mjs', import.meta.url)), '--single'],
        }),
        async (client) => {
            const result = await client.callTool({ name: 'inventory_list', arguments: { query: 'ink' } });
            assert.deepEqual(
                result.structuredContent.items.map((row) => row.name),
                ['Ink']
            );
        }
    );
});

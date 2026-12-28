import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { buildSync } from 'esbuild';
import { createMcpHandler, McpServer } from '@modelcontextprotocol/server';
import { registerAppResource, registerAppTool, RESOURCE_MIME_TYPE } from '@modelcontextprotocol/ext-apps/server';
import { z } from 'zod';

const origin = 'http://localhost:3001';
const root = new URL('../../../dist/mcp-spike/', import.meta.url);
const single = new URL('single/browser/', root);
const hosted = new URL('hosted/browser/', root);
const read = (directory, name) => readFileSync(new URL(name, directory), 'utf8');
const inline = read(single, 'index.html')
    .replace(/<base [^>]+>|<link rel="modulepreload"[^>]+>/g, '')
    .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, file) => `<style>${read(single, file)}</style>`)
    .replace(/<script src="([^"]+)" type="module"><\/script>/g, (_, file) => {
        const bundle = buildSync({
            entryPoints: [fileURLToPath(new URL(file, single))],
            write: false,
            format: 'esm',
            bundle: true,
            minify: true,
        });
        return `<script type="module">${bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script>`;
    });
writeFileSync(new URL('single.html', root), inline);
const assets = new Map(
    readdirSync(hosted)
        .filter((name) => /\.(js|css)$/.test(name))
        .map((name) => [`/assets/${name}`, read(hosted, name)])
);
const views = { hosted: read(hosted, 'index.html'), single: inline };
for (const [mode, html] of Object.entries(views)) {
    const files = mode === 'hosted' ? [html, ...assets.values()] : [html];
    console.log(
        mode,
        files.reduce((sum, text) => sum + gzipSync(text).length, 0),
        'bytes gzip'
    );
}

const handler = createMcpHandler(() => {
    const server = new McpServer({ name: 'packaging', version: '1.0.0' });
    for (const [mode, text] of Object.entries(views)) {
        const uri = `ui://packaging/${mode}.html`;
        const csp = mode === 'hosted' ? { resourceDomains: [origin], baseUriDomains: [origin] } : {};
        registerAppTool(
            server,
            mode,
            {
                description: `Open the ${mode} view`,
                inputSchema: z.object({}),
                annotations: { readOnlyHint: true },
                _meta: { ui: { resourceUri: uri } },
            },
            async () => ({ content: [{ type: 'text', text: `${mode} ready` }] })
        );
        registerAppResource(server, mode, uri, {}, async () => ({
            contents: [{ uri, text, mimeType: RESOURCE_MIME_TYPE, _meta: { ui: { csp } } }],
        }));
    }
    return server;
});

createServer(async (request, response) => {
    const path = request.url;
    const asset = assets.get(path);
    const allowed = asset ? 'http://localhost:8081' : 'http://localhost:8080';
    if (request.headers.host !== 'localhost:3001' || (request.headers.origin && request.headers.origin !== allowed)) {
        return response.writeHead(403).end();
    }
    response.setHeader('Access-Control-Allow-Origin', allowed);
    if (asset)
        return response
            .writeHead(200, { 'Content-Type': path.endsWith('.js') ? 'text/javascript' : 'text/css' })
            .end(asset);
    if (path !== '/mcp') return response.writeHead(404).end();
    if (request.method === 'OPTIONS')
        return response
            .writeHead(204, {
                'Access-Control-Allow-Methods': 'POST',
                'Access-Control-Allow-Headers':
                    'Content-Type, MCP-Protocol-Version, MCP-Session-Id, MCP-Method, MCP-Name',
            })
            .end();
    if (request.method !== 'POST') return response.writeHead(405).end();
    try {
        const body = await new Response(request).text();
        const result = await handler.fetch(
            new Request(origin + path, { method: 'POST', headers: request.headers, body })
        );
        response.writeHead(result.status, Object.fromEntries(result.headers)).end(await result.text());
    } catch (error) {
        console.error(error);
        response.writeHead(500).end();
    }
}).listen(3001, '127.0.0.1');

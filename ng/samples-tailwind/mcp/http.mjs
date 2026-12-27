import { createServer } from 'node:http';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { extname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { createMcpHandler } from '@modelcontextprotocol/server';
import { basicHost, basicSandbox, fixtureAccess, inventoryServer, origin, sandbox } from './server.mjs';

const types = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json',
    '.ico': 'image/x-icon',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.webp': 'image/webp',
    '.woff2': 'font/woff2',
    '.txt': 'text/plain; charset=utf-8',
    '.wasm': 'application/wasm',
};
function directory(path, prefix) {
    const root = fileURLToPath(new URL(path, import.meta.url));
    const assets = new Map();
    if (!existsSync(root)) return assets;
    for (const name of readdirSync(root, { recursive: true, withFileTypes: true })) {
        if (!name.isFile() || !types[extname(name.name)]) continue;
        const full = join(name.parentPath, name.name);
        assets.set(prefix + full.slice(root.length).split(sep).join('/'), full);
    }
    return assets;
}
function file(response, path) {
    if (!path) return response.writeHead(404).end();
    response
        .writeHead(200, { 'Content-Type': types[extname(path instanceof URL ? path.pathname : path)] })
        .end(readFileSync(path));
}

export function allowedRequest(request, expected, origins) {
    const headers = request.headers;
    return (
        headers.host === new URL(expected).host && (headers.origin === undefined || origins.includes(headers.origin))
    );
}
function cors(request, response) {
    response.setHeader('Vary', 'Origin');
    if (request.headers.origin) response.setHeader('Access-Control-Allow-Origin', request.headers.origin);
    response.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
    response.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, Accept, MCP-Protocol-Version, MCP-Session-Id, MCP-Method, MCP-Name, Last-Event-ID'
    );
    response.setHeader('Access-Control-Expose-Headers', 'MCP-Protocol-Version, MCP-Session-Id');
}

async function post(request, response, handler) {
    if (request.method !== 'POST') return response.writeHead(405, { Allow: 'POST, OPTIONS' }).end();
    if (request.headers['content-type']?.split(';')[0] !== 'application/json') return response.writeHead(415).end();
    const body = [];
    let length = 0;
    for await (const chunk of request) {
        length += chunk.length;
        if (length > 1024 * 1024) return response.writeHead(413).end();
        body.push(chunk);
    }
    const controller = new AbortController();
    response.on('close', () => controller.abort());
    const result = await handler.fetch(
        new Request(origin + request.url, {
            method: 'POST',
            headers: request.headers,
            body: Buffer.concat(body),
            signal: controller.signal,
        })
    );
    response.writeHead(result.status, Object.fromEntries(result.headers));
    if (result.body)
        Readable.fromWeb(result.body)
            .on('error', () => response.destroy())
            .pipe(response);
    else response.end();
}

export function localServers() {
    const guide = directory('../../dist/samples-tailwind/browser/', '/');
    const names = JSON.parse(readFileSync(new URL('../../dist/mcp-app/assets.json', import.meta.url), 'utf8'));
    const assets = new Map(
        names.map((name) => [
            '/mcp-assets/' + name,
            new URL('../../dist/mcp-app/hosted/browser/' + name, import.meta.url),
        ])
    );
    const registry = directory('../../dist/agent-registry/', '/');
    const proxy = directory('../../practices-ui-tailwind/mcp-app/sandbox/', '/');
    const handlers = new Map(
        ['hosted', 'single'].map((mode) => [
            mode === 'hosted' ? '/mcp' : '/mcp-single',
            createMcpHandler(() => inventoryServer(mode, fixtureAccess)),
        ])
    );

    const app = createServer(async (req, res) => {
        try {
            const path = req.url.split('?')[0];
            const asset = path.startsWith('/mcp-assets/');
            const handler = handlers.get(path);
            // Only the emitted, public view assets can be read from the opaque inner frame.
            const allowed = assets.has(path)
                ? [sandbox, basicSandbox, origin, 'null']
                : handler
                  ? [basicHost, origin]
                  : [origin];
            if (!allowedRequest(req, origin, allowed)) return res.writeHead(403).end();
            res.setHeader('X-Content-Type-Options', 'nosniff');
            res.setHeader('Cache-Control', 'no-store');
            if (asset || handler) cors(req, res);
            if (req.method === 'OPTIONS' && (asset || handler)) return res.writeHead(204).end();
            if (handler) return await post(req, res, handler);
            if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end();
            if (asset) return file(res, assets.get(path));
            if (registry.has(path)) return file(res, registry.get(path));
            res.setHeader('Content-Security-Policy', "frame-ancestors 'none'");
            return file(res, guide.get(path) ?? (!extname(path) ? guide.get('/index.html') : undefined));
        } catch {
            if (!res.headersSent) res.writeHead(400);
            res.end();
        }
    });
    const isolated = createServer((req, res) => {
        if (!allowedRequest(req, sandbox, [origin, sandbox])) return res.writeHead(403).end();
        if (req.method !== 'GET') return res.writeHead(405).end();
        const path = req.url.split('?')[0];
        if (!['/sandbox.html', '/proxy.js'].includes(path)) return res.writeHead(404).end();
        res.setHeader(
            'Content-Security-Policy',
            [
                "default-src 'none'",
                "frame-src 'self' about:",
                "object-src 'none'",
                "form-action 'none'",
                'frame-ancestors ' + origin,
                'base-uri ' + origin,
                "script-src 'self' 'unsafe-inline' " + origin + '/mcp-assets/',
                "style-src 'unsafe-inline' " + origin + '/mcp-assets/',
                "img-src 'none'",
                "connect-src 'none'",
            ].join('; ')
        );
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        return file(res, proxy.get(path));
    });
    app.once('close', () => {
        for (const handler of handlers.values()) void handler.close();
    });
    return { app, isolated };
}

export function listen() {
    const { app, isolated } = localServers();
    const close = () => {
        app.close();
        isolated.close();
    };
    for (const [server, url] of [
        [app, origin],
        [isolated, sandbox],
    ]) {
        server.on('error', (error) => {
            close();
            console.error(error.message);
            process.exitCode = 1;
        });
        server.listen(Number(new URL(url).port), '127.0.0.1', () => console.log('Listening at ' + url));
    }
    process.once('SIGINT', close);
    process.once('SIGTERM', close);
    return close;
}

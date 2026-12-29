import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { basename, dirname, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { buildSync } from 'esbuild';

const root = new URL('../../dist/mcp-app/', import.meta.url);
const hosted = new URL('hosted/browser/', root);
const assetPath = (name) => {
    const filename = name.replace(/^http:\/\/localhost:3001\/mcp-assets\//, '');
    if (!/^[a-zA-Z0-9_.-]+$/.test(filename)) throw new Error('Expected a local build asset');
    return fileURLToPath(new URL(filename, hosted));
};
const asset = (name) => readFileSync(assetPath(name), 'utf8');
const reachable = new Set();
const html = asset('index.html');
const inline = html
    .replace(/<base\b[^>]*>|<link\b[^>]*\brel="modulepreload"[^>]*>/gi, '')
    .replace(/<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"[^>]*>/gi, (_, file) => {
        reachable.add(basename(assetPath(file)));
        return '<style>' + asset(file).replace(/<\/style/gi, '<\\/style') + '</style>';
    })
    .replace(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/gi, (_, file) => {
        const bundle = buildSync({
            entryPoints: [assetPath(file)],
            metafile: true,
            bundle: true,
            write: false,
            minify: true,
            format: 'esm',
            platform: 'browser',
            legalComments: 'none',
        });
        for (const path of Object.keys(bundle.metafile.inputs)) {
            if (dirname(resolve(path)) !== resolve(fileURLToPath(hosted)))
                throw new Error('Unexpected external dependency');
            reachable.add(basename(path));
        }
        return '<script type="module">' + bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script') + '</script>';
    });
const markup = inline.replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, '$1</script>');
if (
    /<(?:script [^>]*src=|link [^>]*href=|base href=)/i.test(markup) ||
    !markup.includes('<style>') ||
    !markup.includes('<script type="module">')
)
    throw new Error('Incomplete single-file package');
writeFileSync(new URL('single.html', root), inline);

// The application builder can also emit unused optional entries. Serve and measure only the graph rooted at the HTML.
const names = [...reachable].sort();
writeFileSync(new URL('assets.json', root), JSON.stringify(names));
const assets = names.map(asset);
for (const [name, files] of Object.entries({ hosted: [html, ...assets], single: [inline] })) {
    const bytes = files.reduce((sum, text) => sum + Buffer.byteLength(text), 0);
    const gzip = files.reduce((sum, text) => sum + gzipSync(text).length, 0);
    console.log(name, { bytes, gzip, external: files.length - 1 });
}

// The browser owns the lazy view imports. Keep them out of the server dependency graph.
const agent = new URL('../src/app/agent/', import.meta.url);
const { tools } = JSON.parse(readFileSync(new URL('generated/agent-manifest.json', agent), 'utf8'));
const views = tools.filter((tool) => tool.view).map((tool) => tool.view.module);
const server = buildSync({
    absWorkingDir: fileURLToPath(agent),
    entryPoints: {
        tools: fileURLToPath(new URL('generated/server-tools.ts', agent)),
        'change-set': fileURLToPath(
            new URL('../../practices-ui-tailwind/src/lib/change-review/change-set-dto.ts', import.meta.url)
        ),
    },
    tsconfig: fileURLToPath(new URL('../../tsconfig.base.json', import.meta.url)),
    bundle: true,
    format: 'esm',
    platform: 'node',
    write: true,
    external: ['zod', ...views],
    metafile: true,
    outdir: fileURLToPath(root),
    outExtension: { '.js': '.mjs' },
});
if (Object.keys(server.metafile.inputs).some((file) => file.includes('node_modules/@angular/')))
    throw new Error('Server tools must be portable without Angular');

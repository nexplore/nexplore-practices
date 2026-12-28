import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, readFileSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { writeRegistry } = require('../../practices-ui-tailwind/schematics/tools/generate-registry.cjs');
const text = (name) => readFileSync(new URL('../../dist/agent-registry/' + name, import.meta.url), 'utf8');
const json = (name) => JSON.parse(text(name));

test('offers a complete, acyclic source graph and a metadata entry for each copyable part', () => {
    const index = json('registry.json');
    const items = new Map(index.items.map((entry) => [entry.name, entry]));
    const overview = json('components.json');
    const visiting = new Set();
    const seen = new Set();
    function visit(name) {
        assert.ok(!visiting.has(name), 'cycle at ' + name);
        if (seen.has(name)) return;
        assert.ok(items.has(name), 'unknown dependency ' + name);
        visiting.add(name);
        const item = json('r/' + name + '.json');
        assert.equal(item.name, name);
        assert.ok(item.files.length);
        for (const file of item.files) {
            assert.equal(file.type, 'registry:file');
            assert.match(file.target, /^~\/src\/app\/pui\//);
            assert.ok(!file.target.split('/').includes('..'));
            assert.equal(typeof file.content, 'string');
            assert.doesNotMatch(file.path, /\.(stories|spec)\./);
        }
        const meta = overview.components.find((entry) => entry.name === name);
        assert.equal(meta.entryPoint, item.meta.entryPoint);
        assert.deepEqual(item.meta.declarations, meta.declarations);
        for (const dependency of item.registryDependencies) {
            const url = new URL(dependency);
            assert.equal(url.origin, index.homepage);
            visit(url.pathname.slice(3, -5));
        }
        visiting.delete(name);
        seen.add(name);
    }
    for (const name of items.keys()) visit(name);
    const review = json('r/change-review.json').meta.declarations.find((d) => d.selector === 'pui-batch-review');
    assert.ok(review.inputs.some((input) => input.name === 'review' && input.required));
    assert.ok(review.outputs.some((output) => output.name === 'done'));
    assert.equal(review.hostClass, 'pui-batch-review');
    assert.ok(review.examples.some((example) => example.template.includes('<pui-batch-review')));
    assert.ok(review.tokens.includes('--surface'));
    assert.deepEqual(overview.tools, json('agent-manifest.json').tools);
    assert.equal(json('change-set.schema.json').properties.version.const, 1);
    assert.match(text('llms.txt'), /^# Practices UI Tailwind\s+> /);
    assert.ok(text('llms-full.txt').includes('class PuiActionRegistry'));
});

test('ships each chat part with an example and keeps optional view styles with their source', () => {
    const chat = json('r/chat.json');
    const workspace = chat.meta.declarations.find((part) => part.selector === 'pui-chat-workspace');
    assert.ok(
        workspace.inputs.some((input) => input.name === 'mode' && input.required && input.type === 'PuiChatLayout')
    );
    assert.ok(workspace.inputs.some((input) => input.name === 'sidebarWidth' && !input.required));
    assert.deepEqual(
        workspace.outputs.map((output) => output.name),
        ['sidebarWidthChange']
    );
    assert.ok(workspace.slots.includes('[slot=chat]'));
    assert.ok(workspace.examples.some((example) => example.template.includes('[(sidebarWidth)]')));
    const layout = chat.meta.declarations.find((part) => part.selector === '[puiChatLayout]');
    assert.ok(layout.examples.some((example) => example.template.includes('layout.resize($event)')));
    for (const part of chat.meta.declarations) {
        assert.ok(part.examples.length, 'missing chat example for ' + part.selector);
    }
    assert.ok(
        !chat.files.some(
            (file) => file.content.includes('streaming-markdown') || file.content.includes('@modelcontextprotocol/')
        )
    );
    for (const [name, selector] of [
        ['chat-markdown', 'pui-chat-markdown'],
        ['mcp-app-host', 'pui-mcp-app-frame'],
    ]) {
        const entry = json('r/' + name + '.json');
        const part = entry.meta.declarations.find((d) => d.selector === selector);
        assert.ok(part.examples.length);
        assert.ok(part.tokens.includes('--space-action-gap'));
        assert.ok(entry.files.some((file) => file.path.endsWith('.css') && file.content.includes('.' + selector)));
    }
});

test('check mode reports missing, modified and obsolete files without writing', () => {
    const dist = mkdtempSync(join(tmpdir(), 'pui-registry-'));
    const generated = join(dist, 'r', 'item.json');
    const old = join(dist, 'r', 'old.json');
    const data = { dist, output: new Map([['r/item.json', 'new']]) };
    assert.throws(() => writeRegistry(data, true), /Stale registry output/);
    writeRegistry(data, false);
    try {
        writeRegistry(data, true);
        writeFileSync(generated, 'edited');
        writeFileSync(old, 'old');
        assert.throws(() => writeRegistry(data, true), /old\.json.*item\.json/);
        assert.equal(readFileSync(generated, 'utf8'), 'edited');
        assert.equal(readFileSync(old, 'utf8'), 'old');
    } finally {
        unlinkSync(generated);
        unlinkSync(old);
        rmdirSync(join(dist, 'r'));
        rmdirSync(dist);
    }
});

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';

// Resolve package self-references against the built manifest, without the workspace's TypeScript path aliases.
const root = new URL('../../../dist/practices-ui-tailwind/', import.meta.url);
const fromPackage = createRequire(new URL('package.json', root));
const pkg = fromPackage('./package.json');

test('the package handed to the application linker contains a partially compiled label pipe', () => {
    const entry = readFileSync(fromPackage.resolve(pkg.name), 'utf8');
    assert.match(entry, /ɵɵngDeclarePipe\(/);
    assert.ok(existsSync(new URL(pkg.exports['.'].types, root)));
});

test('strict consumers can reset a nullable signal declared by the package', () => {
    const declarations = readFileSync(new URL(pkg.exports['.'].types, root), 'utf8');
    const drawer = declarations.split('\n').find((line) => line.includes('readonly drawer:'));
    assert.match(drawer, /WritableSignal<string \| null>/);
});

test('consumers can resolve the global, theme and per-component CSS imports', () => {
    for (const file of ['styles.css', 'theme-ktbe.css', 'shells.css', 'lib/button/button.css']) {
        assert.ok(existsSync(fromPackage.resolve(`${pkg.name}/${file}`)), file);
    }
});

test('Tailwind scans the compiled templates relative to the package', () => {
    const css = readFileSync(fromPackage.resolve(`${pkg.name}/sources.css`), 'utf8');
    const entry = readFileSync(fromPackage.resolve(`${pkg.name}/tailwind.css`), 'utf8');
    assert.match(entry, /@import '\.\/sources\.css';/);
    assert.ok(css.includes("@source './fesm2022/*.mjs';"));
    assert.match(pkg.exports['.'].default, /^\.\/fesm2022\/[^/]+\.mjs$/);
});

test('the manifest has a stable copy order independent of directory traversal', () => {
    const fromCollection = createRequire(new URL(pkg.schematics, root));
    const manifest = fromCollection('./add-component/files/component-manifest.json');
    for (const entries of [manifest.components, manifest.externalDependencyVersions]) {
        const keys = Object.keys(entries);
        assert.deepEqual(keys, [...keys].sort());
    }
    for (const [name, { files }] of Object.entries(manifest.components)) {
        assert.deepEqual(files, [...files].sort(), name);
    }
});

test('the Angular CLI can resolve every factory, schema and source listed in the package', () => {
    const fromCollection = createRequire(new URL(pkg.schematics, root));
    const collection = fromPackage(pkg.schematics);
    for (const { factory, schema } of Object.values(collection.schematics)) {
        fromCollection.resolve(factory.split('#')[0]);
        fromCollection.resolve(schema);
    }
    const files = './add-component/files/';
    const { components } = fromCollection(files + 'component-manifest.json');
    assert.ok(components.button.files.length);
    for (const { files: sources } of Object.values(components)) {
        for (const source of sources) fromCollection.resolve(files + source);
    }
});

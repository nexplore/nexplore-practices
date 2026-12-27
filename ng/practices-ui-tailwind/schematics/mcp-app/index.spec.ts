import { HostTree } from '@angular-devkit/schematics';
import { SchematicTestRunner } from '@angular-devkit/schematics/testing';
import { expect, it } from '@jest/globals';
import { join } from 'node:path';

const runner = new SchematicTestRunner('test', join(__dirname, '..', 'collection.json'));
function seed() {
    const tree = new HostTree();
    tree.create(
        '/angular.json',
        JSON.stringify({
            projects: {
                sample: {
                    projectType: 'application',
                    sourceRoot: 'projects/sample/src',
                    architect: { build: { builder: '@angular/build:application' } },
                },
            },
        })
    );
    tree.create('/package.json', JSON.stringify({ dependencies: { zod: '4.6.7' } }));
    tree.create('/projects/sample/src/main.ts', '// existing app');
    return tree;
}
it('adds an isolated target once and preserves the application, user routes and installed versions', async () => {
    const tree = await runner.runSchematic('mcp-app', {}, seed());
    const root = '/projects/sample/src/mcp-app/';
    expect(tree.readText(root + 'app.config.ts')).toContain('webMcpBridge: false');
    expect(tree.readJson(root + 'tsconfig.json')).toMatchObject({ extends: '../../../../tsconfig.json' });
    expect(tree.readJson('/package.json')).toMatchObject({
        dependencies: { zod: '4.6.7', '@modelcontextprotocol/ext-apps': '^2.1.0' },
    });
    expect(tree.readJson('/angular.json')).toMatchObject({
        projects: { sample: { architect: { 'mcp-app': { options: { browser: root.slice(1) + 'main.ts' } } } } },
    });
    tree.overwrite(root + 'routes.ts', '// custom routes');
    const before = tree.files.map((file) => [file, tree.readText(file)]);
    const again = await runner.runSchematic('mcp-app', {}, tree);
    expect(again.files.map((file) => [file, again.readText(file)])).toEqual(before);
    expect(again.readText('/projects/sample/src/main.ts')).toBe('// existing app');
});
it('rejects a conflicting target or an unsafe base', async () => {
    const tree = seed();
    await expect(runner.runSchematic('mcp-app', { baseHref: 'file:///tmp/' }, tree)).rejects.toThrow(/absolute HTTP/);
    tree.create('/projects/sample/src/mcp-app/main.ts', '// mine');
    await expect(runner.runSchematic('mcp-app', {}, tree)).rejects.toThrow(/Refusing to replace/);
});

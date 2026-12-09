import { HostTree } from '@angular-devkit/schematics';
import { SchematicTestRunner, UnitTestTree } from '@angular-devkit/schematics/testing';
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import * as path from 'path';
import { setPrettierForTesting } from '../_utils/format';

const collectionPath = path.join(__dirname, '..', 'collection.json');
const DB = '/.practices-ui/schematics.hashdb.json';
const SNAPSHOT_THEME = '/schematics/add-component/files/src/theme.css';
const APP_THEME = '/src/practices-ui-tailwind/theme.css';

function seed(): UnitTestTree {
    const host = new HostTree();
    host.create(
        '/angular.json',
        JSON.stringify({
            version: 1,
            projects: {
                app: {
                    projectType: 'application',
                    root: '',
                    sourceRoot: 'src',
                    architect: { build: { options: { browser: 'src/main.ts', styles: ['src/styles.css'] } } },
                },
            },
        }),
    );
    host.create('/package.json', JSON.stringify({ dependencies: {}, devDependencies: {} }));
    host.create('/src/styles.css', '');
    host.create('/src/app/app.config.ts', 'export const appConfig = { providers: [] };\n');
    host.create(
        '/schematics/add-component/files/component-manifest.json',
        JSON.stringify({
            version: 'v1',
            components: { button: { files: ['src/lib/button/button.ts'], deps: [] } },
            groups: {},
        }),
    );
    host.create('/schematics/add-component/files/src/lib/button/button.ts', 'export const BTN = 1;');
    host.create(SNAPSHOT_THEME, '@theme {\n    --color-brand: red;\n}\n');
    host.create('/schematics/add-component/files/src/tailwind.css', '@layer base {}\n');
    return new UnitTestTree(host);
}

describe('update-components and the styles copied by ng add', () => {
    let runner: SchematicTestRunner;
    beforeEach(() => (runner = new SchematicTestRunner('practices-ui-tailwind', collectionPath)));
    afterEach(() => setPrettierForTesting(undefined));

    async function setUp() {
        const tree = await runner.runSchematic('ng-add', { skipProvider: true }, seed());
        return runner.runSchematic('add-component', { names: 'button' }, tree);
    }

    it('ng add records the theme and the base styles', async () => {
        const tree = await setUp();
        const db = JSON.parse(tree.readContent(DB));
        expect(db.files[APP_THEME]).toMatchObject({ component: 'styles', source: 'src/theme.css' });
        expect(db.files['/src/practices-ui-tailwind/tailwind.css']).toMatchObject({ source: 'src/tailwind.css' });
    });

    it('updates an unchanged theme to the new version of the library', async () => {
        let tree = await setUp();
        tree.overwrite(SNAPSHOT_THEME, '@theme {\n    --color-brand: blue;\n}\n');
        tree = await runner.runSchematic('update-components', {}, tree);
        expect(tree.readContent(APP_THEME)).toContain('--color-brand: blue');
    });

    it('keeps a theme the app changed and shows the library change formatted like the app', async () => {
        let tree = await setUp();
        tree.overwrite(APP_THEME, '@theme {\n    --color-brand: green;\n}\n');
        tree.overwrite(SNAPSHOT_THEME, '@theme { --color-brand: blue; }');
        setPrettierForTesting({
            resolveConfig: async () => ({}),
            format: async (source: string) =>
                source.replace('{ --color-brand: blue; }', '{\n    --color-brand: blue;\n}\n'),
        });
        const logs: string[] = [];
        runner.logger.subscribe((entry) => logs.push(entry.message));
        tree = await runner.runSchematic('update-components', {}, tree);

        expect(tree.readContent(APP_THEME)).toContain('green');
        const diff = logs.find((l) => l.includes('Kept ' + APP_THEME)) ?? '';
        expect(diff).toContain('-    --color-brand: green;');
        expect(diff).toContain('+    --color-brand: blue;');
        expect(diff).not.toContain('+@theme { --color-brand: blue; }');
    });

    it('does not list the styles as a component', async () => {
        let tree = await setUp();
        tree.overwrite('/schematics/add-component/files/src/lib/button/button.ts', 'export const BTN = 2;');
        tree = await runner.runSchematic('update-components', {}, tree);
        const db = JSON.parse(tree.readContent(DB));
        expect(db.runs.at(-1).selection.selected).toEqual(['button']);
    });
});

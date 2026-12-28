import { HostTree } from '@angular-devkit/schematics';
import { SchematicTestRunner, UnitTestTree } from '@angular-devkit/schematics/testing';
import { beforeEach, describe, expect, it } from '@jest/globals';
import * as path from 'path';

const collectionPath = path.join(__dirname, '..', 'collection.json');
const SNAPSHOT = '/schematics/add-component/files/';
const STYLES = '/src/styles.css';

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
        })
    );
    host.create('/package.json', JSON.stringify({ dependencies: {}, devDependencies: {} }));
    host.create(STYLES, 'body { margin: 0; }\n');
    host.create('/src/app/app.config.ts', 'export const appConfig = { providers: [] };\n');
    host.create(
        SNAPSHOT + 'component-manifest.json',
        JSON.stringify({
            version: 'v1',
            components: {
                button: { files: ['src/lib/button/button.directive.ts', 'src/lib/button/button.css'], deps: [] },
                badge: {
                    files: ['src/lib/badge/badge.component.ts', 'src/lib/badge/badge.component.css'],
                    deps: [],
                },
            },
            groups: {},
        })
    );
    host.create(SNAPSHOT + 'src/lib/button/button.directive.ts', 'export const BTN = 1;');
    host.create(
        SNAPSHOT + 'src/lib/button/button.css',
        '@layer components {\n    .pui-button {\n        display: flex;\n    }\n}\n'
    );
    host.create(
        SNAPSHOT + 'src/lib/badge/badge.component.ts',
        "@Component({ selector: 'pui-badge', template: '', styleUrl: './badge.component.css' }) export class Badge {}"
    );
    host.create(SNAPSHOT + 'src/lib/badge/badge.component.css', ':host { display: block; }');
    host.create(SNAPSHOT + 'src/theme.css', ':root {\n    --primary: red;\n}\n');
    host.create(SNAPSHOT + 'src/base.css', '@layer base {\n}\n');
    host.create(SNAPSHOT + 'src/utilities.css', '@utility z-toast {\n    z-index: 1;\n}\n');
    host.create(SNAPSHOT + 'src/animations.css', '@layer components {\n}\n');
    return new UnitTestTree(host);
}

describe('component stylesheets of add-component and update-components', () => {
    let runner: SchematicTestRunner;
    beforeEach(() => (runner = new SchematicTestRunner('practices-ui-tailwind', collectionPath)));

    async function addButton() {
        const tree = await runner.runSchematic('ng-add', { skipProvider: true }, seed());
        return runner.runSchematic('add-component', { names: 'button' }, tree);
    }

    it.each([true, false])(
        'imports each shell part once with the local stylesheet preferred (shell first: %s)',
        async (shellFirst) => {
            let tree = seed();
            tree.create(
                SNAPSHOT + 'src/shells.css',
                "@import './lib/button/button.css';\n@import './lib/sheet/sheet.css';"
            );
            tree = await runner.runSchematic('ng-add', { skipProvider: true, dest: 'src/ui' }, tree);
            if (shellFirst) tree = await runner.runSchematic('add-shell', { shell: 'sidebar' }, tree);
            tree = await runner.runSchematic('add-component', { names: 'button' }, tree);
            tree = await runner.runSchematic('add-shell', { shell: 'sidebar' }, tree);
            const styles = tree.readContent(STYLES);
            expect(styles).not.toContain('shells.css');
            expect(styles).toContain("@import './ui/lib/button/button.css';");
            expect(styles).toContain("@import '@nexplore/practices-ui-tailwind/lib/sheet/sheet.css';");
            expect(styles.match(/button\.css/g)).toHaveLength(1);
            tree = await runner.runSchematic('update-components', {}, tree);
            expect(tree.readContent(STYLES)).toBe(styles);
        }
    );

    it('copies the stylesheet and imports it below the existing imports of the global stylesheet', async () => {
        const tree = await addButton();

        expect(tree.exists('/src/practices-ui-tailwind/lib/button/button.css')).toBe(true);
        const styles = tree.readContent(STYLES);
        const lines = styles.split('\n');
        const importIndex = lines.indexOf("@import './practices-ui-tailwind/lib/button/button.css';");
        expect(importIndex).toBeGreaterThan(lines.indexOf("@import './practices-ui-tailwind/utilities.css';"));
        // Same cascade order as the library entry: component styles before the shared animations
        expect(importIndex).toBeLessThan(lines.indexOf("@import './practices-ui-tailwind/animations.css';"));
        expect(importIndex).toBeLessThan(lines.indexOf('body { margin: 0; }'));
    });

    it('keeps a conditional shell import when it adds a local stylesheet', async () => {
        const host = seed();
        const manualImport = "@import '@nexplore/practices-ui-tailwind/shells.css' layer(custom) screen;";
        host.create(SNAPSHOT + 'src/shells.css', "@import './lib/button/button.css';");
        host.overwrite(STYLES, manualImport + '\n' + host.readContent(STYLES));
        let tree = await runner.runSchematic('ng-add', { skipProvider: true }, host);
        tree = await runner.runSchematic('add-component', { names: 'button' }, tree);
        const styles = tree.readContent(STYLES);
        expect(styles).toContain(manualImport);
        expect(styles).toContain("@import './practices-ui-tailwind/lib/button/button.css';");
    });

    it('does not import a stylesheet twice when it runs again', async () => {
        let tree = await addButton();
        tree = await runner.runSchematic('add-component', { names: 'button' }, tree);

        expect(tree.readContent(STYLES).match(/lib\/button\/button\.css/g)).toHaveLength(1);
    });

    it('keeps an import the app wrote itself', async () => {
        let tree = await runner.runSchematic('ng-add', { skipProvider: true }, seed());
        tree.overwrite(STYLES, '@import "./practices-ui-tailwind/lib/button/button.css";\n' + tree.readContent(STYLES));
        tree = await runner.runSchematic('add-component', { names: 'button' }, tree);

        expect(tree.readContent(STYLES).match(/lib\/button\/button\.css/g)).toHaveLength(1);
    });

    it('does not import component-scoped stylesheets (styleUrl)', async () => {
        let tree = await runner.runSchematic('ng-add', { skipProvider: true }, seed());
        tree = await runner.runSchematic('add-component', { names: 'badge' }, tree);

        expect(tree.exists('/src/practices-ui-tailwind/lib/badge/badge.component.css')).toBe(true);
        expect(tree.readContent(STYLES)).not.toContain('badge.component.css');
    });

    it('update-components imports a stylesheet that a new version of a component brings along', async () => {
        let tree = await addButton();
        tree.create(SNAPSHOT + 'src/lib/button/button-arrows.css', '@layer components {\n}\n');
        const manifest = JSON.parse(tree.readContent(SNAPSHOT + 'component-manifest.json'));
        manifest.components.button.files.push('src/lib/button/button-arrows.css');
        tree.overwrite(SNAPSHOT + 'component-manifest.json', JSON.stringify(manifest));

        tree = await runner.runSchematic('update-components', {}, tree);

        expect(tree.exists('/src/practices-ui-tailwind/lib/button/button-arrows.css')).toBe(true);
        expect(tree.readContent(STYLES)).toContain("@import './practices-ui-tailwind/lib/button/button-arrows.css';");
        expect(tree.readContent(STYLES).match(/lib\/button\/button\.css/g)).toHaveLength(1);
    });
});

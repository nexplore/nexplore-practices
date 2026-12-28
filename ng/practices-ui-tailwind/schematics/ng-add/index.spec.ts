import { HostTree } from '@angular-devkit/schematics';
import { SchematicTestRunner, UnitTestTree } from '@angular-devkit/schematics/testing';
import { beforeEach, describe, expect, it } from '@jest/globals';
import * as path from 'path';

const collectionPath = path.join(__dirname, '..', 'collection.json');

const MAIN_TS = [
    "import { bootstrapApplication } from '@angular/platform-browser';",
    "import { appConfig } from './app/app.config';",
    "import { App } from './app/app';",
    '',
    'bootstrapApplication(App, appConfig).catch((err) => console.error(err));',
    '',
].join('\n');

const APP_CONFIG = [
    "import { ApplicationConfig } from '@angular/core';",
    '',
    'export const appConfig: ApplicationConfig = {',
    '  providers: [],',
    '};',
    '',
].join('\n');

interface SeedOptions {
    styles?: unknown[];
    styleFiles?: Record<string, string>;
    postcss?: unknown;
    devDependencies?: Record<string, string>;
}

function appProject(root: string, styles: unknown[] | undefined) {
    const src = root ? root + '/src' : 'src';
    return {
        projectType: 'application',
        root,
        sourceRoot: src,
        architect: {
            build: {
                builder: '@angular/build:application',
                options: { browser: src + '/main.ts', ...(styles ? { styles } : {}) },
            },
        },
    };
}

function angularJson(styles: unknown[] | undefined) {
    return { version: 1, projects: { app: appProject('', styles) } };
}

function seed(opts: SeedOptions = {}): UnitTestTree {
    const host = new HostTree();
    const styles = 'styles' in opts ? opts.styles : ['src/styles.css'];
    host.create('/angular.json', JSON.stringify(angularJson(styles), null, 2));
    host.create(
        '/package.json',
        JSON.stringify({
            name: 'app',
            version: '0.0.0',
            dependencies: {},
            devDependencies: opts.devDependencies ?? {},
        })
    );
    host.create('/src/main.ts', MAIN_TS);
    host.create('/src/app/app.config.ts', APP_CONFIG);
    const styleFiles = opts.styleFiles ?? { '/src/styles.css': '/* global styles */\n' };
    Object.entries(styleFiles).forEach(([file, content]) => host.create(file, content));
    if (opts.postcss) host.create('/.postcssrc.json', JSON.stringify(opts.postcss));

    seedSnapshot(host);
    return new UnitTestTree(host);
}

function seedSnapshot(host: HostTree) {
    // Snapshot of the library as it is shipped with the schematics
    host.create(
        '/schematics/add-component/files/component-manifest.json',
        JSON.stringify({
            version: 'test',
            components: {
                shell: { files: ['src/lib/shell/shell.ts'], deps: [], externalDependencies: [] },
                providers: {
                    files: ['src/lib/providers/practices-tailwind.providers.ts'],
                    deps: [],
                    externalDependencies: [],
                },
            },
            groups: {},
            externalDependencyVersions: {},
        })
    );
    host.create('/schematics/add-component/files/src/lib/shell/shell.ts', 'export const SHELL = 1;');
    host.create(
        '/schematics/add-component/files/src/lib/providers/practices-tailwind.providers.ts',
        'export function providePracticesTailwind() { return []; }'
    );
    host.create('/schematics/add-component/files/src/theme.css', '@theme { --color-brand: red; }');
    host.create('/schematics/add-component/files/src/theme-nexplore.css', '@theme { --color-brand: blue; }');
    host.create('/schematics/add-component/files/src/base.css', '@layer base { a { color: red; } }');
    host.create('/schematics/add-component/files/src/utilities.css', '@utility z-toast { z-index: 1; }');
    host.create('/schematics/add-component/files/src/animations.css', '@layer components { }');
    host.create('/schematics/add-component/files/src/tailwind.css', "@import './base.css';");
}

const readJson = (tree: UnitTestTree, file: string) => JSON.parse(tree.readContent(file));

describe('ng-add schematic', () => {
    let runner: SchematicTestRunner;
    beforeEach(() => {
        runner = new SchematicTestRunner('practices-ui-tailwind', collectionPath);
    });

    it.each(['sidebar', 'topnav'])('delegates %s to add-shell even without providers', async (shell) => {
        const direct = await runner.runSchematic('add-shell', { shell }, seed());
        const viaSetup = await runner.runSchematic('ng-add', { shell, skipProvider: true }, seed());
        const file = '/src/app/app-shell.ts';
        expect(direct.readText(file)).toContain(
            shell === 'sidebar' ? '<pui-sidebar-shell>' : '<pui-topnav-shell #shell>'
        );
        if (shell === 'topnav') expect(direct.readText(file)).toContain('[vertical]="shell.core.compact()"');
        expect(direct.readText(file)).toContain('NavigationCore.fromRouter(inject(Router))');
        expect(viaSetup.readText(file)).toEqual(direct.readText(file));
        const formatted = viaSetup
            .readText(file)
            .replace("from '@angular/core';", 'from "@angular/core";')
            .replace('<router-outlet />', '<router-outlet\n  />');
        viaSetup.overwrite(file, formatted);
        const rerun = await runner.runSchematic('add-shell', { shell }, viaSetup);
        expect(rerun.readText(file)).toBe(formatted);
        expect(rerun.readText('/src/styles.css').match(/@nexplore\/practices-ui-tailwind\/shells\.css/g)).toHaveLength(
            1
        );
        direct.overwrite(file, 'custom shell');
        await expect(runner.runSchematic('add-shell', { shell }, direct)).rejects.toThrow(/app-shell/);
    });

    describe('Tailwind CSS setup of an app with a CSS stylesheet', () => {
        it('imports Tailwind, theme and library styles and registers the destination as @source', async () => {
            const tree = await runner.runSchematic('ng-add', {}, seed());

            const styles = tree.readContent('/src/styles.css');
            expect(styles).toContain("@import 'tailwindcss';");
            expect(styles).toContain("@import './practices-ui-tailwind/theme.css';");
            expect(styles).toContain("@import './practices-ui-tailwind/base.css';");
            expect(styles).toContain("@import './practices-ui-tailwind/utilities.css';");
            expect(styles).toContain("@import './practices-ui-tailwind/animations.css';");
            expect(tree.exists('/src/practices-ui-tailwind/utilities.css')).toBe(true);
            expect(tree.exists('/src/practices-ui-tailwind/animations.css')).toBe(true);
            expect(styles).toContain("@source './practices-ui-tailwind';");
            expect(styles).toContain("@import '@nexplore/practices-ui-tailwind/sources.css';");
            expect(styles).not.toContain('node_modules');
            // Tailwind first, the app's own styles keep their place below
            expect(styles.indexOf("@import 'tailwindcss'")).toBeLessThan(styles.indexOf('/* global styles */'));
            expect(styles.indexOf("@import 'tailwindcss'")).toBeLessThan(styles.indexOf('theme.css'));
            expect(tree.exists('/src/practices-ui-tailwind/theme.css')).toBe(true);
            expect(tree.exists('/src/practices-ui-tailwind/base.css')).toBe(true);
            // The package entry imports every component stylesheet; add-component imports the copied ones instead
            expect(tree.exists('/src/practices-ui-tailwind/tailwind.css')).toBe(false);
        });

        it('adds the PostCSS plugin and the Tailwind packages and schedules an install', async () => {
            const tree = await runner.runSchematic('ng-add', {}, seed());

            expect(readJson(tree, '/.postcssrc.json')).toEqual({ plugins: { '@tailwindcss/postcss': {} } });
            const pkg = readJson(tree, '/package.json');
            expect(Object.keys(pkg.devDependencies)).toEqual(['@tailwindcss/postcss', 'postcss', 'tailwindcss']);
            expect(pkg.devDependencies.tailwindcss).toMatch(/^\^4\./);
            expect(runner.tasks.map((t) => t.name)).toContain('node-package');
        });

        it('keeps packages the app already has and does not schedule an install if nothing is missing', async () => {
            const tree = await runner.runSchematic(
                'ng-add',
                {},
                seed({
                    devDependencies: { tailwindcss: '^4.2.0', '@tailwindcss/postcss': '^4.2.0', postcss: '^8.5.6' },
                })
            );

            expect(readJson(tree, '/package.json').devDependencies.tailwindcss).toBe('^4.2.0');
            expect(runner.tasks.map((t) => t.name)).not.toContain('node-package');
        });

        it('is idempotent when it is run again', async () => {
            const first = await runner.runSchematic('ng-add', {}, seed());
            const stylesAfterFirst = first.readContent('/src/styles.css');
            const postcssAfterFirst = first.readContent('/.postcssrc.json');
            const packageAfterFirst = first.readContent('/package.json');
            const mainAfterFirst = first.readContent('/src/main.ts');
            const configAfterFirst = first.readContent('/src/app/app.config.ts');

            const second = await runner.runSchematic('ng-add', {}, first);

            expect(second.readContent('/src/styles.css')).toBe(stylesAfterFirst);
            expect(second.readContent('/.postcssrc.json')).toBe(postcssAfterFirst);
            expect(second.readContent('/package.json')).toBe(packageAfterFirst);
            expect(second.readContent('/src/main.ts')).toBe(mainAfterFirst);
            expect(second.readContent('/src/app/app.config.ts')).toBe(configAfterFirst);
            expect(stylesAfterFirst.match(/@import 'tailwindcss'/g)).toHaveLength(1);
        });

        it('keeps the original destination when rerun with CLI defaults', async () => {
            const first = await runner.runSchematic('ng-add', { dest: 'src/ui' }, seed());
            const styles = first.readContent('/src/styles.css');
            const second = await runner.runSchematic('ng-add', {}, first);

            expect(second.readContent('/src/styles.css')).toBe(styles);
            expect(second.readContent('/src/styles.css')).toContain("@import './ui/theme.css';");
            expect(second.exists('/src/practices-ui-tailwind/theme.css')).toBe(false);
            expect(readJson(second, '/.practices-ui/schematics.hashdb.json').dest).toBe('src/ui');
        });

        it('recognizes the setup if the app wrote it by hand', async () => {
            const tree = await runner.runSchematic(
                'ng-add',
                {},
                seed({
                    styleFiles: {
                        '/src/styles.css':
                            '@import "tailwindcss";\n@import "./practices-ui-tailwind/theme.css";\n@source "./practices-ui-tailwind";\nbody { margin: 0; }\n',
                    },
                })
            );

            const styles = tree.readContent('/src/styles.css');
            expect(styles.match(/tailwindcss['"]/g)).toHaveLength(1);
            expect(styles.match(/theme\.css/g)).toHaveLength(1);
            expect(styles.match(/@source/g)).toHaveLength(1);
            expect(styles).toContain("@import './practices-ui-tailwind/base.css';");
        });

        it('fills missing imports in order even when a comment contains the same import', async () => {
            const partial = '/* @import "tailwindcss"; */\n@import "./practices-ui-tailwind/theme.css";\n';
            const tree = await runner.runSchematic('ng-add', {}, seed({ styleFiles: { '/src/styles.css': partial } }));
            const styles = tree.readContent('/src/styles.css');
            expect(styles).toContain("@import 'tailwindcss';");
            expect(styles.indexOf("'tailwindcss'")).toBeLessThan(styles.indexOf('theme.css'));
            expect(styles.indexOf('theme.css')).toBeLessThan(styles.indexOf('base.css'));
            expect(styles.indexOf('base.css')).toBeLessThan(styles.indexOf('animations.css'));
        });

        it('uses the requested theme', async () => {
            const tree = await runner.runSchematic('ng-add', { theme: 'theme-nexplore.css' }, seed());

            expect(tree.readContent('/src/styles.css')).toContain(
                "@import './practices-ui-tailwind/theme-nexplore.css';"
            );
            expect(tree.exists('/src/practices-ui-tailwind/theme-nexplore.css')).toBe(true);
            // A theme variant only overrides tokens; it imports the default theme
            expect(tree.exists('/src/practices-ui-tailwind/theme.css')).toBe(true);
            expect(tree.readContent('/src/styles.css')).not.toContain("@import './practices-ui-tailwind/theme.css';");
            const first = tree.readContent('/src/styles.css');
            const repeated = await runner.runSchematic('ng-add', {}, tree);
            expect(repeated.readContent('/src/styles.css')).toBe(first);
        });

        it('keeps CSS imports before source directives in a Tailwind starter app', async () => {
            const starter =
                '@charset "UTF-8";\n/* @import "old.css"; */\n@import "tailwindcss" source(none);\n@import "./site.css";\n@source "./app";\nbody { margin: 0; }';
            const tree = await runner.runSchematic('ng-add', {}, seed({ styleFiles: { '/src/styles.css': starter } }));
            const styles = tree.readContent('/src/styles.css');
            expect(styles.startsWith('@charset "UTF-8";')).toBe(true);
            expect(styles.match(/@import .tailwindcss./g)).toHaveLength(1);
            expect(styles.indexOf('source(none)')).toBeLessThan(styles.indexOf('theme.css'));
            expect(styles.indexOf('site.css')).toBeLessThan(styles.indexOf('theme.css'));
            expect(styles.lastIndexOf('@import')).toBeLessThan(styles.indexOf('@source'));
            expect(styles).toContain('@source "./app";');
            expect(styles).toContain("@source './practices-ui-tailwind';");
            expect(styles).toContain('body { margin: 0; }');
        });
    });

    describe('PostCSS configuration', () => {
        it('adds the plugin to an existing configuration and keeps the other plugins', async () => {
            const tree = await runner.runSchematic('ng-add', {}, seed({ postcss: { plugins: { autoprefixer: {} } } }));

            expect(readJson(tree, '/.postcssrc.json')).toEqual({
                plugins: { autoprefixer: {}, '@tailwindcss/postcss': {} },
            });
        });

        it('leaves a configuration that already contains the plugin untouched', async () => {
            const tree = await runner.runSchematic(
                'ng-add',
                {},
                seed({ postcss: { plugins: { '@tailwindcss/postcss': { optimize: false } } } })
            );

            expect(readJson(tree, '/.postcssrc.json')).toEqual({
                plugins: { '@tailwindcss/postcss': { optimize: false } },
            });
        });
    });

    describe('app without a usable styles file', () => {
        it('creates and registers src/styles.css if no styles are configured', async () => {
            const tree = await runner.runSchematic('ng-add', {}, seed({ styles: [], styleFiles: {} }));

            expect(tree.exists('/src/styles.css')).toBe(true);
            expect(tree.readContent('/src/styles.css')).toContain("@import 'tailwindcss';");
            expect(readJson(tree, '/angular.json').projects.app.architect.build.options.styles).toEqual([
                'src/styles.css',
            ]);
            expect(readJson(tree, '/.practices-ui/schematics.hashdb.json').globalStylesEntry).toBe('/src/styles.css');
        });

        it('creates and registers src/styles.css if the build has no styles option at all', async () => {
            const tree = await runner.runSchematic('ng-add', {}, seed({ styles: undefined, styleFiles: {} }));

            expect(readJson(tree, '/angular.json').projects.app.architect.build.options.styles).toEqual([
                'src/styles.css',
            ]);
            expect(tree.readContent('/src/styles.css')).toContain("@import 'tailwindcss';");
        });

        it('creates a configured stylesheet that does not exist yet', async () => {
            const tree = await runner.runSchematic('ng-add', {}, seed({ styleFiles: {} }));

            expect(tree.readContent('/src/styles.css')).toContain("@import 'tailwindcss';");
            expect(readJson(tree, '/angular.json').projects.app.architect.build.options.styles).toEqual([
                'src/styles.css',
            ]);
        });

        it('does not register the stylesheet twice when run again', async () => {
            const first = await runner.runSchematic('ng-add', {}, seed({ styles: [], styleFiles: {} }));
            const second = await runner.runSchematic('ng-add', {}, first);

            expect(readJson(second, '/angular.json').projects.app.architect.build.options.styles).toEqual([
                'src/styles.css',
            ]);
        });
    });

    describe('app with a Sass stylesheet', () => {
        const sassApp = () =>
            seed({
                styles: ['src/styles.scss'],
                styleFiles: { '/src/styles.scss': '$c: red;\nbody { color: $c; }\n' },
            });

        it('leaves the Sass file alone and registers a dedicated CSS entry in front of it', async () => {
            const tree = await runner.runSchematic('ng-add', {}, sassApp());

            expect(tree.readContent('/src/styles.scss')).toBe('$c: red;\nbody { color: $c; }\n');
            const entry = tree.readContent('/src/practices-ui-tailwind/styles.css');
            expect(entry).toContain("@import 'tailwindcss';");
            expect(entry).toContain("@import './theme.css';");
            expect(entry).toContain("@import './base.css';");
            expect(entry).toContain("@source './';");
            expect(readJson(tree, '/angular.json').projects.app.architect.build.options.styles).toEqual([
                'src/practices-ui-tailwind/styles.css',
                'src/styles.scss',
            ]);
        });

        it('points @reference of copied components to the CSS entry', async () => {
            const tree = await runner.runSchematic('ng-add', {}, sassApp());

            expect(readJson(tree, '/.practices-ui/schematics.hashdb.json').globalStylesEntry).toBe(
                '/src/practices-ui-tailwind/styles.css'
            );
        });

        it('is idempotent when it is run again', async () => {
            const first = await runner.runSchematic('ng-add', {}, sassApp());
            const second = await runner.runSchematic('ng-add', {}, first);

            expect(second.readContent('/src/practices-ui-tailwind/styles.css')).toBe(
                first.readContent('/src/practices-ui-tailwind/styles.css')
            );
            expect(readJson(second, '/angular.json').projects.app.architect.build.options.styles).toEqual([
                'src/practices-ui-tailwind/styles.css',
                'src/styles.scss',
            ]);
        });
    });

    describe('setup only', () => {
        it('copies no components and adds the provider from the package to the app config', async () => {
            const tree = await runner.runSchematic('ng-add', {}, seed());

            expect(tree.exists('/src/practices-ui-tailwind/lib/shell/shell.ts')).toBe(false);
            expect(tree.getDir('/src/practices-ui-tailwind').subdirs).toEqual([]);
            const config = tree.readContent('/src/app/app.config.ts');
            expect(config).toContain('providePracticesTailwind()');
            expect(config).toContain("from '@nexplore/practices-ui-tailwind'");
            expect(tree.readContent('/src/main.ts')).toBe(MAIN_TS);
        });

        it('does not add the provider a second time', async () => {
            const first = await runner.runSchematic('ng-add', {}, seed());
            const second = await runner.runSchematic('ng-add', {}, first);

            expect(second.readContent('/src/app/app.config.ts').match(/providePracticesTailwind\(/g)).toHaveLength(1);
        });

        it('preserves the Angular title strategy in an app without translation providers', async () => {
            const tree = await runner.runSchematic('ng-add', {}, seed());
            const config = tree.readContent('/src/app/app.config.ts');

            expect(config).not.toContain('provideTranslateService');
            expect(config).not.toContain('@ngx-translate/core');
            // providePractices replaces TitleStrategy with a service that requires TranslateService.
            expect(config).not.toContain('providePractices(');
            expect(config).not.toContain("from '@nexplore/practices-ui'");
            expect(config).toContain('providePracticesTailwind()');
        });

        it('keeps an existing providePractices() setup of the app and adds nothing twice', async () => {
            const app = seed();
            const original = app.readContent('/src/app/app.config.ts');
            app.overwrite(
                '/src/app/app.config.ts',
                original.replace('providers: [', 'providers: [providePractices({}), ')
            );
            const first = await runner.runSchematic('ng-add', {}, app);
            const second = await runner.runSchematic('ng-add', {}, first);
            const config = second.readContent('/src/app/app.config.ts');

            expect(config.match(/providePractices\(/g)).toHaveLength(1);
            expect(config).not.toContain('provideTranslateService');
        });

        it('does not touch the app config with skipProvider', async () => {
            const tree = await runner.runSchematic('ng-add', { skipProvider: true }, seed());

            expect(tree.readContent('/src/app/app.config.ts')).not.toContain('providePracticesTailwind');
            expect(tree.readContent('/src/app/app.config.ts')).not.toContain('provideLucideIcons');
        });

        it('registers the neutral Lucide icon pack by default', async () => {
            const tree = await runner.runSchematic('ng-add', {}, seed());
            const config = tree.readContent('/src/app/app.config.ts');

            expect(config).toContain('provideLucideIcons()');
            expect(config).toContain("from '@nexplore/practices-ui-tailwind/icons-lucide'");
        });

        it('registers the KTBE icon pack when iconPack is ktbe', async () => {
            const tree = await runner.runSchematic('ng-add', { iconPack: 'ktbe' }, seed());
            const config = tree.readContent('/src/app/app.config.ts');

            expect(config).toContain('provideKtbeIcons()');
            expect(config).toContain("from '@nexplore/practices-ui-tailwind/icons-ktbe'");
            expect(config).not.toContain('provideLucideIcons');
        });

        it('skips icon pack registration when iconPack is none', async () => {
            const tree = await runner.runSchematic('ng-add', { iconPack: 'none' }, seed());
            const config = tree.readContent('/src/app/app.config.ts');

            expect(config).not.toContain('provideLucideIcons');
            expect(config).not.toContain('provideKtbeIcons');
        });

        it('does not add a default icon pack when the app already configures icons', async () => {
            const app = seed();
            const original = app.readContent('/src/app/app.config.ts');
            app.overwrite('/src/app/app.config.ts', original.replace('providers: [', 'providers: [provideIcons({}), '));

            const tree = await runner.runSchematic('ng-add', {}, app);
            const config = tree.readContent('/src/app/app.config.ts');

            expect(config).not.toContain('provideLucideIcons');
            expect(config).toContain('provideIcons({})');
        });
    });

    describe('workspace with several applications', () => {
        function multiAppWorkspace(): UnitTestTree {
            const host = new HostTree();
            host.create(
                '/angular.json',
                JSON.stringify({
                    version: 1,
                    projects: {
                        admin: appProject('projects/admin', ['projects/admin/src/styles.css']),
                        shop: appProject('projects/shop', ['projects/shop/src/styles.scss']),
                        lib: { projectType: 'library', root: 'projects/lib', sourceRoot: 'projects/lib/src' },
                    },
                })
            );
            host.create('/package.json', JSON.stringify({ name: 'ws', dependencies: {}, devDependencies: {} }));
            for (const name of ['admin', 'shop']) {
                host.create(`/projects/${name}/src/main.ts`, MAIN_TS);
                host.create(`/projects/${name}/src/app/app.config.ts`, APP_CONFIG);
            }
            host.create('/projects/admin/src/styles.css', '');
            host.create('/projects/shop/src/styles.scss', '');
            seedSnapshot(host);
            return new UnitTestTree(host);
        }

        it('asks for --project', async () => {
            await expect(runner.runSchematic('ng-add', {}, multiAppWorkspace())).rejects.toThrow(/--project/);
        });

        it('only sets up the selected application', async () => {
            const tree = await runner.runSchematic('ng-add', { project: 'shop' }, multiAppWorkspace());

            expect(tree.exists('/projects/shop/src/practices-ui-tailwind/theme.css')).toBe(true);
            expect(tree.readContent('/projects/shop/src/practices-ui-tailwind/styles.css')).toContain(
                "@import 'tailwindcss';"
            );
            expect(readJson(tree, '/angular.json').projects.shop.architect.build.options.styles).toEqual([
                'projects/shop/src/practices-ui-tailwind/styles.css',
                'projects/shop/src/styles.scss',
            ]);
            expect(tree.readContent('/projects/shop/src/app/app.config.ts')).toContain('providePracticesTailwind()');

            expect(tree.readContent('/projects/admin/src/styles.css')).toBe('');
            expect(tree.readContent('/projects/admin/src/app/app.config.ts')).toBe(APP_CONFIG);
            expect(readJson(tree, '/.practices-ui/shop.hashdb.json').dest).toBe(
                'projects/shop/src/practices-ui-tailwind'
            );
            expect(tree.exists('/.practices-ui/schematics.hashdb.json')).toBe(false);
        });

        it('keeps the setups of both applications apart', async () => {
            const shop = await runner.runSchematic('ng-add', { project: 'shop' }, multiAppWorkspace());
            const both = await runner.runSchematic('ng-add', { project: 'admin' }, shop);

            expect(both.readContent('/projects/admin/src/styles.css')).toContain("@source './practices-ui-tailwind';");
            expect(readJson(both, '/.practices-ui/admin.hashdb.json').dest).toBe(
                'projects/admin/src/practices-ui-tailwind'
            );
            expect(readJson(both, '/.practices-ui/shop.hashdb.json').dest).toBe(
                'projects/shop/src/practices-ui-tailwind'
            );
        });

        it('rejects a library project', async () => {
            await expect(runner.runSchematic('ng-add', { project: 'lib' }, multiAppWorkspace())).rejects.toThrow(
                /Unknown application: lib/
            );
        });
    });
});

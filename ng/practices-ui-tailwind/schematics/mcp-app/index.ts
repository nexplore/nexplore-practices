import { Rule, SchematicsException } from '@angular-devkit/schematics';
import { posix } from 'path';
import { resolveApplication } from '../_utils/project';

const peers = { '@modelcontextprotocol/ext-apps': '^2.1.0', '@modelcontextprotocol/client': '^2.0.0', zod: '^4.2.0' };
const main = `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { RouterOutlet } from '@angular/router';
import { config } from './app.config';

@Component({
    selector: 'app-tool-view',
    imports: [RouterOutlet],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: '<router-outlet />',
})
class ToolView {}
void bootstrapApplication(ToolView, config);
`;
const config = `import { APP_BASE_HREF } from '@angular/common';
import { ApplicationConfig, provideZonelessChangeDetection } from '@angular/core';
import { provideRouter, withHashLocation } from '@angular/router';
import { provideMcpAppBridge } from '@nexplore/practices-ui-tailwind/mcp-app';
import { routes } from './routes';

export const config: ApplicationConfig = {
    providers: [
        provideZonelessChangeDetection(),
        { provide: APP_BASE_HREF, useValue: '/' },
        provideRouter(routes, withHashLocation()),
        provideMcpAppBridge({ name: 'Tool views', version: '1.0.0', webMcpBridge: false }),
    ],
};
`;
const routes = `import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Routes } from '@angular/router';
import { PuiMcpAppBridge } from '@nexplore/practices-ui-tailwind/mcp-app';

@Component({
    selector: 'app-result',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: '<p role="status">{{ bridge.connected() ? "Connected" : "Connecting…" }}</p>',
})
class ResultView {
    readonly bridge = inject(PuiMcpAppBridge);
}
export const routes: Routes = [{ path: '', component: ResultView }];
`;
const format = (value: unknown) => JSON.stringify(value, null, 2) + '\n';

export function mcpApp(options: { project?: string; baseHref?: string }): Rule {
    return (tree) => {
        const app = resolveApplication(tree, options.project);
        if (!app.name) throw new SchematicsException('An Angular application is required.');
        const workspace = tree.readJson('/angular.json') as {
            projects: Record<string, { architect?: Record<string, unknown>; targets?: Record<string, unknown> }>;
        };
        const project = workspace.projects[app.name];
        const targets = project.architect ?? project.targets ?? (project.architect = {});
        const base = new URL(options.baseHref ?? 'http://localhost:3001/mcp-assets/');
        if (
            !['http:', 'https:'].includes(base.protocol) ||
            base.username ||
            base.password ||
            base.search ||
            base.hash ||
            !base.pathname.endsWith('/')
        )
            throw new SchematicsException('Use an absolute HTTP(S) asset URL ending in /.');
        const dir = posix.join(app.sourceRoot, 'mcp-app');
        const target = {
            builder: '@angular/build:application',
            options: {
                browser: dir + '/main.ts',
                index: dir + '/index.html',
                tsConfig: dir + '/tsconfig.json',
                baseHref: base.href,
                styles: [dir + '/styles.css'],
                outputPath: 'dist/' + app.name + '-mcp-app',
                outputHashing: 'all',
                optimization: { scripts: true, styles: { inlineCritical: false, minify: true } },
            },
        };
        if (targets['mcp-app'] && format(targets['mcp-app']) !== format(target))
            throw new SchematicsException('An unrelated mcp-app target already exists.');
        const source: Record<string, string> = {
            'main.ts': main,
            'app.config.ts': config,
            'routes.ts': routes,
            'index.html':
                '<!doctype html><html lang="en"><head><meta charset="utf-8"><base href="/"><title>Tool view</title></head><body><app-tool-view></app-tool-view></body></html>\n',
            'styles.css': "@import '@nexplore/practices-ui-tailwind/styles.css';\n",
            'tsconfig.json': format({
                extends: posix.relative('/' + dir, '/tsconfig.json'),
                compilerOptions: { types: [] },
                files: ['main.ts'],
            }),
        };
        for (const [name, text] of Object.entries(source)) {
            const file = posix.join(dir, name);
            if (!tree.exists(file)) tree.create(file, text);
            else if (!targets['mcp-app'] && tree.readText(file) !== text)
                throw new SchematicsException('Refusing to replace ' + file);
        }
        if (!targets['mcp-app']) {
            targets['mcp-app'] = target;
            tree.overwrite('/angular.json', format(workspace));
        }
        const pkg = tree.readJson('/package.json') as {
            dependencies?: Record<string, string>;
            devDependencies?: Record<string, string>;
        };
        const dependencies = pkg.dependencies ?? (pkg.dependencies = {});
        let changed = false;
        for (const [name, range] of Object.entries(peers)) {
            if (dependencies[name] || pkg.devDependencies?.[name]) continue;
            dependencies[name] = range;
            changed = true;
        }
        if (changed) tree.overwrite('/package.json', format(pkg));
    };
}

import { JsonObject } from '@angular-devkit/core';
import { chain, noop, Rule, SchematicContext, Tree } from '@angular-devkit/schematics';
import { addRootProvider } from '@schematics/angular/utility';
import * as fs from 'fs';
import * as path from 'path';
import { readHashDb, writeHashDb } from '../_utils/hash-db';
import { MANIFEST_RELATIVE_PREFIX } from '../_utils/plan';
import { Application, defaultDestination, resolveApplication } from '../_utils/project';
import {
    copyLibraryStyle,
    ensurePostcssConfig,
    ensureTailwindDependencies,
    LIB_PKG_NAME,
    setupGlobalStyles,
} from '../_utils/tailwind-setup';

type NgAddOptions = JsonObject & {
    project?: string;
    theme?: string;
    skipProvider?: boolean;
    dest?: string;
};

const PROVIDER = 'providePracticesTailwind';

/**
 * Sets an application up for the library: Tailwind CSS, theme, base styles and the root provider.
 * Components are not copied here; they are added one by one with the `add-component` schematic.
 */
export function ngAdd(options: NgAddOptions): Rule {
    return (tree: Tree, context: SchematicContext) => {
        const app = resolveApplication(tree, options.project);
        const theme = validateTheme(options.theme, discoverThemes(tree), context);
        const db = readHashDb(tree, app);
        // The first run decides the destination; later runs keep it even if the CLI passes defaults
        const dest = db.dest ?? options.dest ?? defaultDestination(app);
        if (!db.dest) {
            db.dest = dest;
            writeHashDb(tree, db, app);
        }

        copyLibraryStyle(tree, context, theme, dest);
        copyLibraryStyle(tree, context, 'tailwind.css', dest);
        setupGlobalStyles(tree, context, theme, dest, app);
        ensurePostcssConfig(tree, context);
        ensureTailwindDependencies(tree, context);

        const projectOption = app.name && app.sharedWorkspace ? ` --project ${app.name}` : '';
        context.logger.info(
            `[ng-add] Done. Add components with: ng generate ${LIB_PKG_NAME}:add-component --names button${projectOption}`,
        );

        if (options.skipProvider || !app.name || hasProvider(tree, app)) return noop();
        return chain([
            addRootProvider(app.name, ({ code, external }) => code`${external(PROVIDER, LIB_PKG_NAME)}()`),
            () => context.logger.info(`[ng-add] Added ${PROVIDER}() to the root providers`),
        ]);
    };
}

/** True if any source file of the application already calls the provider (e.g. from an earlier run). */
function hasProvider(tree: Tree, app: Application): boolean {
    let found = false;
    tree.getDir('/' + app.sourceRoot).visit((file) => {
        if (found || !file.endsWith('.ts') || file.endsWith('.spec.ts')) return;
        if (tree.readText(file).includes(PROVIDER + '(')) found = true;
    });
    return found;
}

function discoverThemes(tree: Tree): string[] {
    const themes: string[] = [];
    const isTheme = (file: string) => /^theme(-.*)?\.css$/.test(file);
    // Unit tests (and tools) provide the snapshot through the tree
    tree.getDir(MANIFEST_RELATIVE_PREFIX + 'src').subfiles.forEach((file) => {
        if (isTheme(file)) themes.push(file);
    });
    // Published package: the snapshot is next to the compiled schematics, not part of the host tree
    const themesDir = path.resolve(__dirname, '..', 'add-component', 'files', 'src');
    if (fs.existsSync(themesDir)) {
        for (const file of fs.readdirSync(themesDir)) {
            if (isTheme(file)) themes.push(file);
        }
    }
    return Array.from(new Set(themes)).sort();
}

function validateTheme(requested: string | undefined, themes: string[], context: SchematicContext): string {
    if (requested && themes.includes(requested)) return requested;
    if (requested) {
        context.logger.warn(`[ng-add] Requested theme ${requested} not found. Falling back to default.`);
    }
    if (themes.includes('theme.css')) return 'theme.css';
    return themes[0] || 'theme.css';
}

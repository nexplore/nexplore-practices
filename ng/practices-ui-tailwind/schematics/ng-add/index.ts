import { JsonObject } from '@angular-devkit/core';
import { chain, noop, Rule, SchematicContext, Tree } from '@angular-devkit/schematics';
import { addRootProvider } from '@schematics/angular/utility';
import * as fs from 'fs';
import * as path from 'path';
import { contentHash, isSameContent, readHashDb, STYLES_COMPONENT, writeHashDb } from '../_utils/hash-db';
import { MANIFEST_RELATIVE_PREFIX } from '../_utils/plan';
import { Application, defaultDestination, resolveApplication } from '../_utils/project';
import {
    copyLibraryStyle,
    ensurePostcssConfig,
    ensureTailwindDependencies,
    LIB_PKG_NAME,
    setupGlobalStyles,
    SHARED_STYLESHEETS,
} from '../_utils/tailwind-setup';

type IconPackOption = 'lucide' | 'ktbe' | 'none';

type NgAddOptions = JsonObject & {
    project?: string;
    theme?: string;
    iconPack?: IconPackOption;
    skipProvider?: boolean;
    dest?: string;
};

const PROVIDER = 'providePracticesTailwind';
const TRANSLATE_PKG = '@ngx-translate/core';
const PRACTICES_UI_PKG = '@nexplore/practices-ui';
const ICON_PACK_PROVIDERS: Record<Exclude<IconPackOption, 'none'>, { fn: string; pkg: string }> = {
    lucide: { fn: 'provideLucideIcons', pkg: `${LIB_PKG_NAME}/icons-lucide` },
    ktbe: { fn: 'provideKtbeIcons', pkg: `${LIB_PKG_NAME}/icons-ktbe` },
};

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

        // A theme variant (theme-*.css) imports the default theme and overrides some of its tokens
        const shared = [...SHARED_STYLESHEETS];
        const styleFiles = theme === 'theme.css' ? [theme, ...shared] : ['theme.css', theme, ...shared];
        for (const file of styleFiles) {
            const copied = copyLibraryStyle(tree, context, file, dest);
            // Recorded so that update-components keeps them up to date (unless the app changes them)
            if (copied && !db.files[copied.destPath] && isSameContent(tree.readText(copied.destPath), copied.content)) {
                db.files[copied.destPath] = {
                    hash: contentHash(copied.content),
                    component: STYLES_COMPONENT,
                    source: 'src/' + file,
                    lastUpdatedByRunId: 'ng-add',
                };
                writeHashDb(tree, db, app);
            }
        }
        setupGlobalStyles(tree, context, theme, dest, app);
        ensurePostcssConfig(tree, context);
        ensureTailwindDependencies(tree, context);

        const projectOption = app.name && app.sharedWorkspace ? ` --project ${app.name}` : '';
        context.logger.info(
            `[ng-add] Done. Add components with: ng generate ${LIB_PKG_NAME}:add-component --names button${projectOption}`,
        );

        if (options.skipProvider || !app.name) return noop();
        const appName = app.name;
        const rules: Rule[] = [];
        if (!callsAny(tree, app, [PROVIDER])) {
            rules.push(
                addRootProvider(appName, ({ code, external }) => code`${external(PROVIDER, LIB_PKG_NAME)}()`),
                () => context.logger.info(`[ng-add] Added ${PROVIDER}() to the root providers`),
            );
        }
        // The components translate their labels with ngx-translate; without a setup they would show the raw keys
        if (!callsAny(tree, app, ['provideTranslateService', 'TranslateModule.forRoot'])) {
            rules.push(
                addRootProvider(
                    appName,
                    ({ code, external }) =>
                        code`${external('provideTranslateService', TRANSLATE_PKG)}({ lang: 'en', fallbackLang: 'en', loader: ${external('provideTranslateLoader', TRANSLATE_PKG)}(${external('PracticesTailwindTranslateLoader', LIB_PKG_NAME)}) })`,
                ),
                () =>
                    context.logger.info(
                        '[ng-add] Added provideTranslateService() with the default texts of the library',
                    ),
            );
        }
        // providePractices() provides the TitleService (page titles, breadcrumbs of the side navigation)
        if (!callsAny(tree, app, ['providePractices'])) {
            rules.push(
                addRootProvider(
                    appName,
                    ({ code, external }) => code`${external('providePractices', PRACTICES_UI_PKG)}()`,
                ),
                () => context.logger.info('[ng-add] Added providePractices() to the root providers'),
            );
        }
        // Register the selected icon pack unless the user opted out or already wired an icon provider
        const iconPack: IconPackOption = options.iconPack ?? 'lucide';
        if (
            iconPack !== 'none' &&
            !callsAny(tree, app, ['provideLucideIcons', 'provideKtbeIcons', 'provideIcons', 'provideIconResolver'])
        ) {
            const pack = ICON_PACK_PROVIDERS[iconPack];
            if (pack) {
                rules.push(
                    addRootProvider(appName, ({ code, external }) => code`${external(pack.fn, pack.pkg)}()`),
                    () => context.logger.info(`[ng-add] Added ${pack.fn}() from ${pack.pkg} to the root providers`),
                );
            }
        }
        return rules.length ? chain(rules) : noop();
    };
}

/** True if any source file of the application already calls one of the functions (e.g. from an earlier run). */
function callsAny(tree: Tree, app: Application, functions: string[]): boolean {
    let found = false;
    tree.getDir('/' + app.sourceRoot).visit((file) => {
        if (found || !file.endsWith('.ts') || file.endsWith('.spec.ts')) return;
        const text = tree.readText(file);
        if (functions.some((fn) => text.includes(fn + '('))) found = true;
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

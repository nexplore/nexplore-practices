import { JsonObject } from '@angular-devkit/core';
import { Rule, SchematicContext, Tree } from '@angular-devkit/schematics';
import { getExtractionLayoutConfig } from '../_utils/config';
import { contentHash, isSameContent, readHashDb, writeHashDb } from '../_utils/hash-db';
import { ImportResolutionContext, mapOriginalToNew, resolveAndRewriteImport } from '../_utils/import-resolver';
import {
    loadManifest,
    readLibraryPackageJson,
    resolveExternalDependencyVersion,
    resolveSelectedComponents,
} from '../_utils/manifest';
import { expandPlan, readPackagedFile } from '../_utils/plan';
import { defaultDestination, resolveApplication } from '../_utils/project';
import {
    addStylesheetImports,
    findGlobalStylesEntry,
    globalComponentStylesheets,
    rewriteGlobalStylesReference,
} from '../_utils/styles-entry';
import { isExcluded, isFoundationFile, isWhitelisted } from '../_utils/whitelist';

type AddComponentOptions = JsonObject & {
    project?: string;
    dest: string;
    names?: string;
    all?: boolean;
    moduleExports?: string;
    rewriteImports: boolean;
};

const LIB_PKG_NAME = '@nexplore/practices-ui-tailwind';

export function addComponent(options: AddComponentOptions): Rule {
    return (tree: Tree, context: SchematicContext) => {
        const app = resolveApplication(tree, options.project);
        const runId = Date.now().toString(36);
        const start = Date.now();
        const manifest = loadManifest(tree);
        const selected = resolveSelectedComponents(manifest, options);
        if (!selected.length) {
            context.logger.warn('[add-component] No components selected.');
            return tree;
        }
        context.logger.info(`[add-component] Selected components (including deps): ${selected.join(', ')}`);

        // Gather external dependencies from selected components
        const externalDepSet = new Set<string>();
        selected.forEach((comp) => {
            const entry = manifest.components[comp];
            if (entry && entry.externalDependencies) {
                entry.externalDependencies.forEach((d) => externalDepSet.add(d));
            }
        });
        const externalDeps = Array.from(externalDepSet).sort();
        if (externalDeps.length) {
            context.logger.info('[add-component] External dependencies referenced: ' + externalDeps.join(', '));
        }

        // Default destination root when not provided
        const hashDb = readHashDb(tree, app);
        const globalStylesAbs = hashDb.globalStylesEntry ?? findGlobalStylesEntry(app);
        const destRoot = normalizePath(options.dest || hashDb.dest || defaultDestination(app));
        if (!hashDb.dest) {
            hashDb.dest = destRoot;
        } else if (destRoot && hashDb.dest !== destRoot) {
            context.logger.info(
                `[add-component] Overriding previous destination ${hashDb.dest} with new dest ${destRoot}`,
            );
            hashDb.dest = destRoot;
        }
        const effectiveDest = hashDb.dest;

        const pkgVersion = readLibraryPackageJson().version;
        hashDb.libVersion = pkgVersion;
        hashDb.manifestVersion = manifest.version;

        const summary = { created: 0, skippedIdentical: 0, skippedConflict: 0 };

        // Phase 1: collect initial component file set
        const libRoot = 'src/lib';
        const planned = new Set<string>(); // original absolute paths (no leading /)
        const componentToFiles = new Map<string, string[]>();
        for (const comp of selected) {
            const entry = manifest.components[comp];
            if (!entry) continue;
            componentToFiles.set(comp, entry.files);
            entry.files.filter((f) => !isExcluded(f) && !isFoundationFile(f)).forEach((f) => planned.add(f));
        }

        // Import resolution context
        getExtractionLayoutConfig(); // currently returns constants; retained for future extension
        const ctxResolve: ImportResolutionContext = {
            libRoot,
            destRoot: effectiveDest,
            selectedComponents: new Set(selected),
            mapping: new Map(),
            ensureFilePlanned: (orig) => {
                if (planned.has(orig)) return;
                if (isWhitelisted(orig)) planned.add(orig);
            },
        };

        // Phase 2: discover shared dependencies (imports) and resources (templates, styles) of every planned file
        const IMPORT_RE = /import\s+(?:[^'";]+?from\s+)?['"]([^'";]+)['"];?/g;
        const pkgName = LIB_PKG_NAME;
        expandPlan(planned, ctxResolve, (rel) => readPackagedFile(tree, rel), pkgName);
        // The plan is complete, rewriting import specifiers below must not add files to it anymore
        ctxResolve.ensureFilePlanned = () => undefined;

        context.logger.debug(
            `[add-component] Planned total files: ${planned.size} (components: ${selected.length}, external deps: ${
                planned.size - selected.length
            }), files: ${Array.from(planned).join(', ')}`,
        );

        // Phase 3: actually copy all planned files (components + discovered shared)
        for (const originalRel of planned) {
            const compName = originalRel.split('/')[2]; // src/lib/<comp>/...
            const isComponentFile = selected.includes(compName);
            const buf = readPackagedFile(tree, originalRel);
            if (!buf) {
                context.logger.warn(`[add-component] Missing planned file ${originalRel}`);
                continue;
            }
            const newAbs = mapOriginalToNew(originalRel, ctxResolve);
            const destPath = newAbs.startsWith('/') ? newAbs : '/' + newAbs;
            let content = buf.toString('utf8');
            if (options.rewriteImports && originalRel.endsWith('.ts')) {
                // Rewrite import specifiers generically
                content = content.replace(IMPORT_RE, (full, spec) => {
                    const rewritten = resolveAndRewriteImport(originalRel, destPath, spec, ctxResolve, pkgName);
                    if (rewritten) {
                        return full.replace(spec, rewritten);
                    }
                    return full;
                });
            }
            content = rewriteGlobalStylesReference(content, destPath, globalStylesAbs);
            if (tree.exists(destPath)) {
                const existingBuf = tree.read(destPath);
                if (existingBuf && isSameContent(existingBuf.toString('utf8'), content)) {
                    context.logger.debug(`[add-component] Skipping identical file: ${destPath}`);
                    summary.skippedIdentical++;
                    continue;
                } else if (existingBuf) {
                    summary.skippedConflict++;
                    context.logger.warn(`[add-component] Conflict (left untouched): ${destPath}`);
                    continue;
                }
            }
            ensureDir(tree, destPath);
            tree.create(destPath, content);
            summary.created++;
            context.logger.debug(`[add-component] Created file: ${destPath}, ${content.length} bytes`);
            hashDb.files[destPath] = {
                hash: contentHash(content),
                component: isComponentFile ? compName : 'shared',
                sourceVersion: pkgVersion,
                lastUpdatedByRunId: runId,
            };
        }

        // Component styles are part of the Tailwind build of the app: the global stylesheet imports them
        const stylesheets = globalComponentStylesheets(planned, (rel) => readPackagedFile(tree, rel)).map((rel) =>
            mapOriginalToNew(rel, ctxResolve),
        );
        const importedStyles = addStylesheetImports(tree, globalStylesAbs, stylesheets);
        if (importedStyles.length) {
            context.logger.info(`[add-component] Imported ${importedStyles.join(', ')} in ${globalStylesAbs}`);
        } else if (stylesheets.length && !globalStylesAbs?.endsWith('.css')) {
            context.logger.warn(
                `[add-component] No CSS global stylesheet found; import these from it: ${stylesheets.join(', ')}`,
            );
        }

        hashDb.runs.push({
            runId,
            timestamp: new Date().toISOString(),
            action: 'add',
            selection: { selected },
            summary,
        });
        writeHashDb(tree, hashDb, app);

        // Patch root package.json with any missing external dependencies
        if (externalDeps.length) {
            const pkgPath = '/package.json';
            const pkgBuf = tree.read(pkgPath);
            if (pkgBuf) {
                try {
                    const pkg = JSON.parse(pkgBuf.toString('utf8')) as {
                        dependencies?: Record<string, string>;
                        devDependencies?: Record<string, string>;
                        peerDependencies?: Record<string, string>;
                    };
                    const dependencies = pkg.dependencies || (pkg.dependencies = {});
                    const already = new Set([
                        ...Object.keys(pkg.dependencies || {}),
                        ...Object.keys(pkg.devDependencies || {}),
                        ...Object.keys(pkg.peerDependencies || {}),
                    ]);
                    const toAdd: Record<string, string> = {};
                    for (const dep of externalDeps) {
                        if (already.has(dep)) continue;
                        const version = resolveExternalDependencyVersion(manifest, dep);
                        if (!version) {
                            context.logger.warn(
                                `[add-component] No version found for external dependency ${dep}; skipping automatic add.`,
                            );
                            continue;
                        }
                        toAdd[dep] = version;
                    }
                    const toAddKeys = Object.keys(toAdd);
                    if (toAddKeys.length) {
                        toAddKeys.forEach((k) => (dependencies[k] = toAdd[k]));
                        tree.overwrite(pkgPath, JSON.stringify(pkg, null, 2));
                        context.logger.info(
                            `[add-component] Added ${toAddKeys.length} external package(s) to dependencies: ${toAddKeys.join(', ')}`,
                        );
                    } else {
                        context.logger.info('[add-component] No new external dependency packages needed.');
                    }
                } catch (e) {
                    context.logger.warn(
                        '[add-component] Failed to parse or update package.json: ' + (e as Error).message,
                    );
                }
            } else {
                context.logger.warn('[add-component] package.json not found; cannot add external dependencies.');
            }
        }
        context.logger.info(
            `[add-component] Completed in ${Date.now() - start}ms. Created=${summary.created}, Identical=${summary.skippedIdentical}, Conflicts=${summary.skippedConflict}`,
        );
        return tree;
    };
}

function normalizePath(p: string): string {
    return p.replace(/\\/g, '/').replace(/\/$/, '');
}

function ensureDir(tree: Tree, filePath: string) {
    const segments = filePath.split('/');
    for (let i = 1; i < segments.length; i++) {
        const dir = segments.slice(0, i).join('/');
        if (dir && !tree.exists(dir)) {
            // Schematics Tree auto-creates parent dirs when creating files; explicit ensure optional
        }
    }
}

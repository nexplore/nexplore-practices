import { JsonObject } from '@angular-devkit/core';
import { Rule, SchematicContext, Tree } from '@angular-devkit/schematics';
import { unifiedDiff } from '../_utils/diff';
import { formatLikeApp } from '../_utils/format';
import {
    contentHash,
    HashDb,
    isSameContent,
    matchesRecordedHash,
    readHashDb,
    STYLES_COMPONENT,
    writeHashDb,
} from '../_utils/hash-db';
import { ImportResolutionContext, mapOriginalToNew, resolveAndRewriteImport } from '../_utils/import-resolver';
import { loadManifest, resolveSelectedComponents } from '../_utils/manifest';
import { expandPlan, readPackagedFile } from '../_utils/plan';
import { defaultDestination, resolveApplication } from '../_utils/project';
import {
    addStylesheetImports,
    findGlobalStylesEntry,
    globalComponentStylesheets,
    rewriteGlobalStylesReference,
} from '../_utils/styles-entry';
import { isExcluded, isFoundationFile, isWhitelisted } from '../_utils/whitelist';

type UpdateComponentsOptions = JsonObject & {
    project?: string;
    dest: string;
    names?: string;
    all?: boolean;
    moduleExports?: string;
    apply: 'auto' | 'conflicts' | 'all';
    rewriteImports: boolean;
};

export function updateComponents(options: UpdateComponentsOptions): Rule {
    return async (tree: Tree, context: SchematicContext) => {
        const app = resolveApplication(tree, options.project);
        const runId = Date.now().toString(36);
        const start = Date.now();
        const manifest = loadManifest(tree);
        const hashDb = readHashDb(tree, app);
        if (!hashDb.dest) {
            context.logger.error('[update-components] Hash DB missing dest. Run add-component first.');
            return tree;
        }
        const hasExplicitSelection = !!(options.all || options.names || options.moduleExports);
        const selected = hasExplicitSelection
            ? resolveSelectedComponents(manifest, options)
            : resolveSelectedComponents(manifest, { names: installedComponents(hashDb).join(',') });
        if (!selected.length) {
            context.logger.warn('[update-components] No components selected (and none were added before).');
            return tree;
        }
        const destRoot = hashDb.dest;
        const applyMode = options.apply || 'auto';
        hashDb.globalStylesEntry = hashDb.globalStylesEntry ?? findGlobalStylesEntry(app);

        const summary = {
            added: 0,
            updated: 0,
            unchanged: 0,
            skipped: 0,
            recorded: 0,
            conflicts: [] as string[],
            overwritten: [] as string[],
        };

        // Build planned set (component + discovered shared whitelisted) similar to add-component
        const planned = new Set<string>(); // original paths (src/..)
        const libRoot = 'src/lib';
        const componentToFiles = new Map<string, string[]>();
        for (const comp of selected) {
            const entry = manifest.components[comp];
            if (!entry) continue;
            componentToFiles.set(comp, entry.files);
            entry.files.filter((f) => !isExcluded(f) && !isFoundationFile(f)).forEach((f) => planned.add(f));
        }

        const ctxResolve: ImportResolutionContext = {
            libRoot,
            destRoot,
            selectedComponents: new Set(selected),
            mapping: new Map(),
            ensureFilePlanned: (orig) => {
                if (planned.has(orig)) return;
                if (isWhitelisted(orig)) planned.add(orig);
            },
        };

        const IMPORT_RE = /import\s+(?:[^'";]+?from\s+)?['"]([^'";]+)['"];?/g;
        const pkgName = '@nexplore/practices-ui-tailwind';
        expandPlan(planned, ctxResolve, (rel) => readPackagedFile(tree, rel), pkgName);
        // The plan is complete, rewriting import specifiers below must not add files to it anymore
        ctxResolve.ensureFilePlanned = () => undefined;

        /** Updates one file of the app to `packagedContent` unless the app changed it (then a diff is shown). */
        const updateFile = async (destPath: string, packagedContent: string, component: string, source?: string) => {
            const dbEntry = hashDb.files[destPath];
            const currentContent = tree.exists(destPath) ? tree.readText(destPath) : undefined;
            const record = () =>
                (hashDb.files[destPath] = {
                    hash: contentHash(packagedContent),
                    component,
                    ...(source ? { source } : {}),
                    sourceVersion: hashDb.libVersion,
                    lastUpdatedByRunId: runId,
                });

            if (currentContent === undefined) {
                tree.create(destPath, packagedContent);
                record();
                summary.added++;
                context.logger.info(`[update-components] Added ${destPath}`);
                return;
            }
            if (isSameContent(currentContent, packagedContent)) {
                if (!dbEntry || !matchesRecordedHash(currentContent, dbEntry.hash)) {
                    record();
                    summary.recorded++;
                }
                summary.unchanged++;
                return;
            }

            // The file differs from the new version: either an update of the library or a local edit (or both)
            const untouched = !!dbEntry && matchesRecordedHash(currentContent, dbEntry.hash);
            if (untouched) {
                if (applyMode === 'conflicts') {
                    summary.skipped++;
                    return;
                }
                tree.overwrite(destPath, packagedContent);
                record();
                summary.updated++;
                context.logger.info(`[update-components] Updated ${destPath}`);
                return;
            }

            // Local edits are never replaced without showing what is lost. The app formats its copies, so the library
            // version is formatted the same way before diffing; otherwise the diff is mostly formatting.
            const diff = unifiedDiff(
                `${destPath} (yours)`,
                `${destPath} (library ${hashDb.libVersion ?? ''})`,
                currentContent,
                await formatLikeApp(packagedContent, destPath),
            );
            const reason = dbEntry ? 'has local changes' : 'was not added by add-component';
            if (applyMode === 'auto') {
                summary.conflicts.push(destPath);
                context.logger.warn(`[update-components] Kept ${destPath}: it ${reason}. Changes of the library:
${diff}`);
                return;
            }
            tree.overwrite(destPath, packagedContent);
            record();
            summary.overwritten.push(destPath);
            context.logger.warn(`[update-components] Overwrote ${destPath} (it ${reason}). Replaced:
${diff}`);
        };

        for (const originalRel of planned) {
            const compName = originalRel.startsWith('src/lib/') ? originalRel.split('/')[2] : undefined;
            const isComponentFile = compName ? selected.includes(compName) : false;
            const packagedBuf = readPackagedFile(tree, originalRel);
            if (!packagedBuf) {
                context.logger.warn(`[update-components] Missing planned file ${originalRel}`);
                continue;
            }
            const newAbs = mapOriginalToNew(originalRel, ctxResolve);
            const destPath = newAbs.startsWith('/') ? newAbs : '/' + newAbs;
            const packagedContentOriginal = packagedBuf.toString('utf8');
            let packagedContent = packagedContentOriginal;
            if (options.rewriteImports && originalRel.endsWith('.ts')) {
                packagedContent = packagedContentOriginal.replace(IMPORT_RE, (full, spec) => {
                    const rewritten = resolveAndRewriteImport(originalRel, destPath, spec, ctxResolve, pkgName);
                    return rewritten ? full.replace(spec, rewritten) : full;
                });
            }
            packagedContent = rewriteGlobalStylesReference(packagedContent, destPath, hashDb.globalStylesEntry);
            await updateFile(destPath, packagedContent, isComponentFile && compName ? compName : 'shared');
        }

        // Stylesheets a new version of a component brings along are imported like add-component does
        const importedStyles = addStylesheetImports(
            tree,
            hashDb.globalStylesEntry,
            globalComponentStylesheets(planned, (rel) => readPackagedFile(tree, rel)).map((rel) =>
                mapOriginalToNew(rel, ctxResolve),
            ),
        );
        if (importedStyles.length) {
            context.logger.info(
                `[update-components] Imported ${importedStyles.join(', ')} in ${hashDb.globalStylesEntry}`,
            );
        }

        // Theme and base styles copied by ng add
        for (const [destPath, entry] of Object.entries(hashDb.files)) {
            if (entry.component !== STYLES_COMPONENT || !entry.source) continue;
            const packagedBuf = readPackagedFile(tree, entry.source);
            if (!packagedBuf) continue;
            await updateFile(destPath, packagedBuf.toString('utf8'), STYLES_COMPONENT, entry.source);
        }

        // A run is recorded when it changed files or found local changes, not when everything was up to date
        const changed =
            summary.added +
                summary.updated +
                summary.recorded +
                summary.overwritten.length +
                summary.conflicts.length +
                importedStyles.length >
            0;
        if (changed) {
            hashDb.runs.push({
                runId,
                timestamp: new Date().toISOString(),
                action: 'update',
                selection: { selected, apply: applyMode },
                summary,
            });
            writeHashDb(tree, hashDb, app);
        }
        context.logger.info(
            `[update-components] Completed in ${Date.now() - start}ms. Added=${summary.added} Updated=${summary.updated} Unchanged=${summary.unchanged} Conflicts=${summary.conflicts.length} Overwritten=${summary.overwritten.length}`,
        );
        if (summary.conflicts.length) {
            context.logger.warn(
                `[update-components] ${summary.conflicts.length} file(s) with local changes were kept (diffs above): ${summary.conflicts.join(', ')}. ` +
                    'Merge the changes by hand, or rerun with --apply all to replace them with the library version.',
            );
        }
        return tree;
    };
}

/** Components that were added before, taken from the hash db (files shared between components are not listed). */
function installedComponents(hashDb: HashDb): string[] {
    const names = new Set<string>();
    Object.values(hashDb.files).forEach((entry) => {
        if (entry.component && entry.component !== 'shared' && entry.component !== STYLES_COMPONENT) {
            names.add(entry.component);
        }
    });
    return Array.from(names).sort();
}

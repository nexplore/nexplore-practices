import { Tree } from '@angular-devkit/schematics';
import * as fs from 'fs';
import * as path from 'path';
import { preProcessFile } from 'typescript';
import { ImportResolutionContext, resolveAndRewriteImport } from './import-resolver';
import { isExcluded } from './whitelist';

export const MANIFEST_RELATIVE_PREFIX = '/schematics/add-component/files/';

/**
 * Reads a file of the packaged library snapshot, either from the tree (unit tests seed it there) or from the installed
 * package next to the compiled schematics.
 */
export function readPackagedFile(tree: Tree, originalRel: string): Buffer | null {
    const fromTree = tree.read(MANIFEST_RELATIVE_PREFIX + originalRel);
    if (fromTree) return fromTree;
    try {
        const candidate = path.join(path.resolve(__dirname, '..', 'add-component', 'files'), originalRel);
        if (fs.existsSync(candidate)) return fs.readFileSync(candidate);
    } catch {
        /* ignore fallback FS errors */
    }
    return null;
}

function stripComments(source: string): string {
    return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/.*$/gm, '');
}

/** Scan real module specifiers, including re-exports. Offsets refer to the original source, so edit from the end. */
export function rewriteModuleSpecifiers(source: string, resolve: (specifier: string) => string | null): string {
    const { importedFiles } = preProcessFile(source);
    for (const { fileName, pos, end } of importedFiles.reverse()) {
        const replacement = resolve(fileName);
        if (replacement && replacement !== fileName) {
            // TypeScript starts the reference at its opening quote, with the length of the module name.
            source = source.slice(0, pos + 1) + replacement + source.slice(end + 1);
        }
    }
    return source;
}

/** Relative resources (`templateUrl`, `styleUrl`, `styleUrls`) referenced by an Angular component source. */
export function findResourceReferences(source: string): string[] {
    const refs = new Set<string>();
    const single = /\b(?:templateUrl|styleUrl)\s*:\s*(['"`])([^'"`]+)\1/g;
    let match: RegExpExecArray | null;
    while ((match = single.exec(source))) refs.add(match[2]);

    const list = /\bstyleUrls\s*:\s*\[([^\]]*)\]/g;
    while ((match = list.exec(source))) {
        const item = /(['"`])([^'"`]+)\1/g;
        let entry: RegExpExecArray | null;
        while ((entry = item.exec(match[1]))) refs.add(entry[2]);
    }
    return Array.from(refs).filter((r) => r.startsWith('.'));
}

/**
 * Grows `planned` until it is closed: every planned TypeScript file contributes the (whitelisted) files it imports and
 * the templates / stylesheets it references. Without this a component that is only pulled in through an import would be
 * copied without its template and styles.
 */
export function expandPlan(
    planned: Set<string>,
    ctx: ImportResolutionContext,
    readOriginal: (originalRel: string) => Buffer | null,
    pkgName: string
): void {
    const scanned = new Set<string>();
    const queue = Array.from(planned);
    const discovery: ImportResolutionContext = {
        ...ctx,
        ensureFilePlanned(file) {
            if (planned.has(file)) return;
            // A relative path such as './core' can name core.ts or core/index.ts. Prefer the file, as TypeScript does.
            if (file.endsWith('.ts') && !readOriginal(file)) {
                const index = file.slice(0, -3) + '/index.ts';
                if (planned.has(index) || readOriginal(index)) {
                    ctx.ensureFilePlanned(index);
                    return;
                }
            }
            ctx.ensureFilePlanned(file);
        },
    };
    while (queue.length) {
        const rel = queue.pop() as string;
        if (scanned.has(rel)) continue;
        scanned.add(rel);
        if (!rel.endsWith('.ts')) continue;

        const buf = readOriginal(rel);
        if (!buf) continue;
        const content = buf.toString('utf8');
        for (const { fileName } of preProcessFile(content).importedFiles) {
            resolveAndRewriteImport(rel, '', fileName, discovery, pkgName);
        }

        for (const ref of findResourceReferences(stripComments(content))) {
            const target = path.posix.normalize(path.posix.join(path.posix.dirname(rel), ref));
            if (!isExcluded(target)) planned.add(target);
        }

        for (const candidate of planned) {
            if (!scanned.has(candidate)) queue.push(candidate);
        }
    }
}

import { Tree } from '@angular-devkit/schematics';
import { posix } from 'path';
import { atRule, type AtRule, parse } from 'postcss';
import { LIB_PKG_NAME, SHELLS } from './config';
import { findResourceReferences, readPackagedFile } from './plan';
import { Application } from './project';

export function findGlobalStylesEntry(app: Application): string | undefined {
    const style = app.build?.options?.styles?.[0];
    const file = typeof style === 'string' ? style : style?.input;
    return file ? '/' + file.replace(/^\//, '') : undefined;
}

export function rewriteGlobalStylesReference(content: string, filePath: string, globalStylesPath?: string): string {
    if (!globalStylesPath || !/\.(css|ts)$/.test(filePath)) return content;
    const relative = posix.relative(posix.dirname(filePath), globalStylesPath);
    const specifier = relative.startsWith('.') ? relative : './' + relative;
    return content.replace(/@reference\s+(["'])(?:[^"']*?)styles\.css\1;?/g, (_match, quote) => {
        return '@reference ' + quote + specifier + quote + ';';
    });
}

/**
 * Stylesheets of the planned library files that belong in the global Tailwind build: every `src/lib/**.css` that no
 * component references through `styleUrl`/`styleUrls` (those are component-scoped and bundled by Angular).
 */
export function globalComponentStylesheets(planned: Iterable<string>, read: (rel: string) => Buffer | null): string[] {
    const files = Array.from(planned);
    const scoped = new Set<string>();
    for (const file of files.filter((f) => f.endsWith('.ts'))) {
        const source = read(file)?.toString('utf8');
        if (!source) continue;
        findResourceReferences(source)
            .filter((ref) => ref.endsWith('.css'))
            .forEach((ref) => scoped.add(posix.join(posix.dirname(file), ref)));
    }
    return files.filter((f) => /^src\/lib\/.+\.css$/.test(f) && !scoped.has(f)).sort();
}

/**
 * Adds an `@import` for each stylesheet to the global stylesheet of the app, below its existing imports (before the
 * import of the shared `animations.css`, if there is one). Stylesheets
 * that are already imported are skipped, so running it again changes nothing. Returns the added specifiers.
 */
export function addStylesheetImports(
    tree: Tree,
    entry: string | undefined,
    stylesheets: string[],
    dest: string
): string[] {
    if (!entry || !entry.endsWith('.css') || !tree.exists(entry) || !stylesheets.length) return [];
    const content = tree.readText(entry);
    const specifier = (file: string) => {
        if (file.startsWith(PACKAGE)) return file;
        const rel = posix.relative(posix.dirname(entry), file);
        return rel.startsWith('.') ? rel : './' + rel;
    };
    const parts: ShellPart[] = [];
    if (stylesheets.includes(SHELLS) || content.includes(SHELLS) || content.includes(PACKAGE + 'lib/')) {
        // Derive the parts from the shipped CSS so both installation orders use the same list.
        const shells = readPackagedFile(tree, 'src/shells.css');
        if (shells) {
            parse(shells.toString()).walkAtRules('import', (rule) => {
                const path = importPath(rule);
                if (path?.startsWith('./lib/')) {
                    parts.push({ packaged: PACKAGE + path.slice(2), local: specifier(posix.join('/', dest, path)) });
                }
            });
        }
    }
    const updated = mergeStylesheet(content, stylesheets.map(specifier), [], parts);
    if (updated.content !== content) tree.overwrite(entry, updated.content);
    return updated.added;
}

const PACKAGE = LIB_PKG_NAME + '/';
type ShellPart = { packaged: string; local: string };
const importPath = (rule: AtRule) => rule.params.match(/^(?:url\(\s*)?['"]([^'"]+)['"]/)?.[1];

/** Insert only missing directives. Preserve user imports (including Tailwind options) and the CSS prelude. */
export function mergeStylesheet(content: string, imports: string[], sources: string[] = [], parts: ShellPart[] = []) {
    const sheet = parse(content);
    const rules = sheet.nodes.filter((node): node is AtRule => node.type === 'atrule');
    const byPath = new Map<string, AtRule>();
    for (const rule of rules) {
        const path = importPath(rule);
        if (rule.name === 'import' && path) byPath.set(path, rule);
    }
    // Expand the generated bundle only when a local copy supplies one of its styles. Never replace
    // a user-authored conditional or layered import with an unconditional one.
    const present = (path: string) => byPath.has(path) || imports.includes(path);
    const simple = (rule: AtRule | undefined) => !rule || /^['"][^'"]+['"]$/.test(rule.params);
    const bundle = byPath.get(SHELLS);
    if (present(SHELLS) && simple(bundle) && parts.some((part) => present(part.local))) {
        const remaining = parts.filter((part) => !present(part.local)).map((part) => part.packaged);
        bundle?.remove();
        byPath.delete(SHELLS);
        imports = [...remaining, ...imports.filter((path) => path !== SHELLS)];
    }
    for (const { packaged, local } of parts) {
        const rule = byPath.get(packaged);
        if (rule && simple(rule) && present(local)) {
            rule.remove();
            byPath.delete(packaged);
        }
    }
    const scanned = new Set(rules.filter((rule) => rule.name === 'source').map(importPath));
    const paths = [...byPath.keys()];
    const added = imports.filter((spec) => {
        if (byPath.has(spec)) return false;
        // A selected variant already imports the default theme. Keep it when ng add runs again with defaults.
        return !(
            posix.basename(spec) === 'theme.css' &&
            paths.some((p) => posix.dirname(p) === posix.dirname(spec) && /^theme-.+\.css$/.test(posix.basename(p)))
        );
    });
    const newSources = sources.filter((spec) => !scanned.has(spec));
    if (!added.length && !newSources.length) return { content: sheet.toString(), added };

    const appendToPrelude = (rule: AtRule) => {
        const last = sheet.nodes
            .filter((node) => node.type === 'atrule' && ['charset', 'import'].includes(node.name))
            .pop();
        if (last) sheet.insertAfter(last, rule);
        else sheet.prepend(rule);
    };
    // Fill gaps before the next known import, leaving app imports and Tailwind modifiers intact.
    let before = byPath.get(paths.find((p) => posix.basename(p) === 'animations.css'));
    for (const spec of [...imports].reverse()) {
        if (byPath.has(spec)) {
            before = byPath.get(spec);
            continue;
        }
        if (!added.includes(spec)) continue;
        const rule = atRule({ name: 'import', params: `'${spec}'` });
        if (before) sheet.insertBefore(before, rule);
        else appendToPrelude(rule);
        before = rule;
    }
    for (const spec of newSources) appendToPrelude(atRule({ name: 'source', params: `'${spec}'` }));
    sheet.raws.semicolon = true;
    return { content: sheet.toString(), added };
}

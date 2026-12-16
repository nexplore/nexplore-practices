import { Tree } from '@angular-devkit/schematics';
import { posix } from 'path';
import { findResourceReferences } from './plan';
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
export function addStylesheetImports(tree: Tree, entry: string | undefined, stylesheets: string[]): string[] {
    if (!entry || !entry.endsWith('.css') || !tree.exists(entry) || !stylesheets.length) return [];
    const content = tree.readText(entry);
    const specifiers = stylesheets
        .map((file) => {
            if (file.startsWith('@nexplore/practices-ui-tailwind/')) return file;
            const rel = posix.relative(posix.dirname(entry), file);
            return rel.startsWith('.') ? rel : './' + rel;
        })
        .filter((spec) => !new RegExp(`@import\\s+(?:url\\()?['"]${escapeRegExp(spec)}['"]`).test(content));
    if (!specifiers.length) return [];

    const lines = content.split('\n');
    let lastImport = -1;
    lines.forEach((line, index) => {
        if (/^@import\s/.test(line)) lastImport = index;
    });
    // The shared animations come after the component styles (same order as the library entry tailwind.css)
    const animations = lines.findIndex((line) => /^@import\s.*animations\.css['"]/.test(line));
    const at = animations >= 0 ? animations : lastImport + 1;
    lines.splice(at, 0, ...specifiers.map((spec) => `@import '${spec}';`));
    tree.overwrite(entry, lines.join('\n'));
    return specifiers;
}

function escapeRegExp(text: string): string {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

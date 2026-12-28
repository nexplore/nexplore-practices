// Whitelist configuration for files that can be auto-planned outside explicit component entries.
// Paths are evaluated relative to the library root 'src/'.
import { minimatch } from 'minimatch';

const patterns: string[] = [
    'lib/**', // everything under src/lib
    '*.module.ts', // root Angular modules
    'styles.css', // global styles
];

// Files that exist for the development of the library only (Storybook, unit tests) and must never end up in an app.
const excludedPatterns: string[] = [
    '**/*.spec.ts',
    '**/*.test.ts',
    '**/*.stories.*',
    '**/*.mdx',
    '**/stories/**',
    '**/spec/**',
];

/**
 * Files compiled into the package entry (`src/foundation.ts`): providers and the configuration tokens. Apps import them
 * from the package, so copied components and `providePracticesTailwind()` share the same tokens. They are never copied.
 */
const foundationFiles: string[] = [
    'src/foundation.ts',
    'src/lib/feedback/contracts.ts',
    'src/lib/feedback/controller.ts',
    'src/lib/feedback/sources.ts',
    'src/lib/feedback/providers.ts',
    'src/lib/form/form.config.ts',
    'src/lib/icons/icon-names.ts',
    'src/lib/icons/icon-registry.ts',
    'src/lib/labels/labels.ts',
    'src/lib/labels/label.pipe.ts',
    'src/lib/popup/types.ts',
    'src/lib/selection/selection.config.ts',
];

export function isFoundationFile(originalAbs: string): boolean {
    return foundationFiles.includes(originalAbs);
}

export function isExcluded(originalAbs: string): boolean {
    return excludedPatterns.some((p) => minimatch(originalAbs, p, { dot: true }));
}

export function isWhitelisted(originalAbs: string): boolean {
    if (!originalAbs.startsWith('src/')) return false;
    if (isExcluded(originalAbs) || isFoundationFile(originalAbs)) return false;
    const rel = originalAbs.slice(4);
    return patterns.some((p) => minimatch(rel, p, { dot: true }));
}

export function getWhitelistPatterns(): string[] {
    return [...patterns];
}

export function getExcludedPatterns(): string[] {
    return [...excludedPatterns];
}

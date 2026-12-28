import { Tree } from '@angular-devkit/schematics';
import * as crypto from 'crypto';
import { Application } from './project';

export interface HashDbFileEntry {
    hash: string;
    component: string;
    sourceVersion?: string;
    /** Path in the package for files outside of the components (theme and base styles copied by ng add). */
    source?: string;
    lastUpdatedByRunId: string;
}

/** `component` of the theme and base styles ng add copies. */
export const STYLES_COMPONENT = 'styles';
export interface HashDb {
    schemaVersion: string;
    manifestVersion?: string;
    libVersion?: string;
    dest?: string;
    globalStylesEntry?: string; // cached absolute path like '/src/styles.css'
    runs: Array<{ runId: string; timestamp: string; action: 'add' | 'update'; selection: any; summary: any }>;
    files: Record<string, HashDbFileEntry>;
}

const DB_PATH = '.practices-ui/schematics.hashdb.json';
const SCHEMA_VERSION = '1.0.0';

function projectDbPath(app?: Application): string {
    return app?.sharedWorkspace ? '.practices-ui/' + encodeURIComponent(app.name) + '.hashdb.json' : DB_PATH;
}

export function readHashDb(tree: Tree, app?: Application): HashDb {
    let buf = tree.read(projectDbPath(app));
    if (!buf && app?.sharedWorkspace) {
        const legacy = readHashDb(tree);
        // The old database belongs to the application whose source tree contains its destination.
        if (legacy.dest?.replace(/^\//, '').startsWith(app.sourceRoot + '/')) return legacy;
    }
    if (!buf) {
        return { schemaVersion: SCHEMA_VERSION, runs: [], files: {} };
    }
    try {
        return JSON.parse(buf.toString('utf8')) as HashDb;
    } catch (e) {
        throw new Error('Failed to parse hash db: ' + e);
    }
}

export function writeHashDb(tree: Tree, db: HashDb, app?: Application) {
    const file = projectDbPath(app);
    const content = JSON.stringify(db, null, 2);
    if (tree.exists(file)) tree.overwrite(file, content);
    else tree.create(file, content);
}

export function sha256(content: string | Buffer): string {
    return crypto.createHash('sha256').update(content).digest('hex');
}

/**
 * Normalizes source text so that two files compare equal when they only differ in formatting.
 *
 * The Angular CLI formats every file a schematic creates with the Prettier of the workspace: indentation, line breaks,
 * quotes, trailing commas, semicolons and parentheses around multi-line expressions change. A plain hash of the packaged
 * content would therefore never match the file on disk. The normalized text is only used to detect changes, it is never
 * written anywhere.
 *
 * Whitespace between words (e.g. between class names) and the text of comments still count: a change of the library
 * that only touches them is delivered. Changes that only add or remove parentheses are not detected.
 */
export function normalizeForCompare(content: string): string {
    return (
        content
            // The leading * of block comment lines; Prettier (with plugins) may rewrap comments
            .replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/\n\s*\*(?!\/)/g, ' '))
            .replace(/\s+/g, ' ')
            // Prettier puts a leading `|` / `&` in front of multi-line union and intersection types
            .replace(/([=:<(,])\s*[|&](?![|&])/g, '$1')
            .replace(/"/g, "'")
            .replace(/,(?=\s*[)\]}>])/g, '')
            .replace(/[();]/g, ' ')
            // Whitespace next to punctuation is up to the formatter
            .replace(/\s*([{}[\]<>=:,.'`|&?!+*/-])\s*/g, '$1')
            .replace(/\s+/g, ' ')
            .trim()
    );
}

/** The normalization of earlier versions, which ignored all whitespace and comments (to read old hash dbs). */
function legacyNormalizeForCompare(content: string): string {
    return content
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/(^|[^:'"])\/\/[^\n]*/gm, '$1')
        .replace(/\s+/g, '')
        .replace(/([=:<(,])[|&](?![|&])/g, '$1')
        .replace(/"/g, "'")
        .replace(/,(?=[)\]}>])/g, '')
        .replace(/[();]/g, '');
}

/** Formatting insensitive hash used to detect local modifications. */
export function contentHash(content: string | Buffer): string {
    return sha256(normalizeForCompare(content.toString()));
}

export function isSameContent(a: string, b: string): boolean {
    return normalizeForCompare(a) === normalizeForCompare(b);
}

/**
 * True if `current` is what was recorded in the hash db (also for entries recorded as plain hash by earlier versions).
 */
export function matchesRecordedHash(current: string, recordedHash: string): boolean {
    return (
        contentHash(current) === recordedHash ||
        sha256(legacyNormalizeForCompare(current)) === recordedHash ||
        sha256(current) === recordedHash
    );
}

import { describe, expect, it } from '@jest/globals';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Runtime library conventions (OnPush, signal APIs, standalone, host classes, tokens, RxJS allowlist,
 * CSS layers, and a11y) are enforced at error level by ESLint (`eslint.config.js`) and Stylelint
 * (`stylelint.config.cjs`).
 *
 * This spec only checks Storybook `*.stories.ts` files, which are globally excluded by the workspace
 * root `ng/eslint.config.js`.
 */
function storyFiles(dir: string = __dirname): string[] {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const file = path.join(dir, entry.name);
        if (entry.isDirectory()) return storyFiles(file);
        return /\.stories\.(ts|with-entrance-animation\.ts)$/.test(entry.name) ? [file] : [];
    });
}

const relative = (file: string) => path.relative(__dirname, file).replace(/\\/g, '/');

describe('library conventions (stories excluded from root ESLint)', () => {
    it('uses no Tailwind CSS 3 opacity utilities in stories', () => {
        const offending = storyFiles().filter((file) =>
            /\b(bg|text|border|divide|placeholder|ring)-opacity-\d+/.test(fs.readFileSync(file, 'utf8')),
        );
        expect(offending.map(relative)).toEqual([]);
    });

    it('does not import deprecated @angular/animations in stories', () => {
        const offending = storyFiles().filter((file) => {
            const content = fs.readFileSync(file, 'utf8');
            return content.includes('@angular/animations') || content.includes('platform-browser/animations');
        });
        expect(offending.map(relative)).toEqual([]);
    });

    it('uses host metadata instead of @HostBinding / @HostListener in stories', () => {
        const offending = storyFiles().filter((file) =>
            /@Host(Binding|Listener)\(/.test(fs.readFileSync(file, 'utf8')),
        );
        expect(offending.map(relative)).toEqual([]);
    });
});

import { describe, expect, it } from '@jest/globals';
import * as fs from 'fs';
import * as path from 'path';

const srcDir = path.resolve(__dirname, '..', '..', 'src');
const themeFiles = fs.readdirSync(srcDir).filter((f) => /^theme(-.*)?\.css$/.test(f));

function tokens(file: string): Set<string> {
    const css = fs.readFileSync(path.join(srcDir, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    return new Set(Array.from(css.matchAll(/(--[\w-]+)\s*:/g), (m) => m[1]));
}

describe('themes', () => {
    it('ships more than one theme', () => {
        expect(themeFiles).toContain('theme.css');
        expect(themeFiles.length).toBeGreaterThan(1);
    });

    it.each(themeFiles)('%s defines the same tokens as theme.css', (file) => {
        const reference = tokens('theme.css');
        const actual = tokens(file);
        expect([...reference].filter((t) => !actual.has(t))).toEqual([]);
        expect([...actual].filter((t) => !reference.has(t))).toEqual([]);
    });

    it.each(themeFiles)('%s only references variables it defines or Tailwind provides', (file) => {
        const css = fs.readFileSync(path.join(srcDir, file), 'utf8');
        const defined = tokens(file);
        const used = Array.from(css.matchAll(/var\((--[\w-]+)/g), (m) => m[1]);
        expect(used.filter((v) => !defined.has(v) && !v.startsWith('--tw-'))).toEqual([]);
    });

    it.each(themeFiles)('%s defines a dark theme block and maps tokens with @theme inline', (file) => {
        const css = fs.readFileSync(path.join(srcDir, file), 'utf8');
        expect(css).toMatch(/\.dark[\s\S]*\[data-theme='dark'\]/);
        expect(css).toContain('@theme inline');
    });

    it.each(themeFiles)('%s does not expose primitive tokens inside @theme inline', (file) => {
        const css = fs.readFileSync(path.join(srcDir, file), 'utf8');
        const themeBlock = css.match(/@theme\s+inline\s*\{([\s\S]*?)\}/)?.[1] ?? '';
        expect(themeBlock).not.toContain('--primitive-');
    });
});

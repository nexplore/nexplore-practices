import { describe, expect, it } from '@jest/globals';
import * as fs from 'fs';
import * as path from 'path';

const srcDir = path.resolve(__dirname, '..', '..', 'src');
const themeFiles = fs.readdirSync(srcDir).filter((f) => /^theme(-.*)?\.css$/.test(f));
const variants = themeFiles.filter((f) => f !== 'theme.css');

function read(file: string): string {
    return fs.readFileSync(path.join(srcDir, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
}

function tokens(css: string): Set<string> {
    return new Set(Array.from(css.matchAll(/(--[\w-]+)\s*:/g), (m) => m[1]));
}

/** Custom properties declared in the blocks whose selector matches. */
function blockTokens(css: string, selector: RegExp): Set<string> {
    const result = new Set<string>();
    for (const match of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        if (selector.test(match[1].trim())) tokens(match[2]).forEach((t) => result.add(t));
    }
    return result;
}

const ROOT = /^:root$/;
const DARK = /\.dark/;

describe('themes', () => {
    it('only opts KTBE into button growth and respects reduced motion', () => {
        expect(read('theme.css')).toContain('--button-hover-scale: none;');
        expect(read('theme-ktbe.css')).toContain('--button-hover-scale: 1.05;');
        expect(read('theme-nexplore.css')).not.toContain('--button-hover-scale:');
        expect(read('lib/button/button.css')).toMatch(
            /prefers-reduced-motion: no-preference\)\s*\{[^}]+scale: var\(--button-hover-scale\)/,
        );
    });

    it('ships more than one theme', () => {
        expect(themeFiles).toContain('theme.css');
        expect(variants.length).toBeGreaterThan(0);
    });

    it('theme.css defines a dark theme block and maps tokens with @theme inline', () => {
        const css = read('theme.css');
        expect(css).toMatch(/\.dark[\s\S]*\[data-theme='dark'\]/);
        expect(css).toContain('@theme inline');
    });

    it('theme.css only references variables it defines or Tailwind provides', () => {
        const css = read('theme.css');
        const defined = tokens(css);
        const used = Array.from(css.matchAll(/var\((--[\w-]+)/g), (m) => m[1]);
        expect(used.filter((v) => !defined.has(v) && !v.startsWith('--tw-'))).toEqual([]);
    });

    it('theme.css does not expose primitive tokens inside @theme inline', () => {
        const themeBlock = read('theme.css').match(/@theme\s+inline\s*\{([\s\S]*?)\}/)?.[1] ?? '';
        expect(themeBlock).not.toContain('--primitive-');
    });

    it.each(variants)('%s imports theme.css first and only overrides tokens', (file) => {
        const css = read(file);
        expect(css.trim().startsWith("@import './theme.css';")).toBe(true);
        expect(css).not.toContain('@theme');
        const reference = tokens(read('theme.css'));
        expect([...tokens(css)].filter((t) => !reference.has(t))).toEqual([]);
    });

    it.each(variants)('%s only references tokens of theme.css', (file) => {
        const defined = tokens(read('theme.css'));
        const used = Array.from(read(file).matchAll(/var\((--[\w-]+)/g), (m) => m[1]);
        expect(used.filter((v) => !defined.has(v))).toEqual([]);
    });

    // `:root` and `.dark` have the same specificity: on `<html class="dark">` an override in the variant's `:root`
    // would win over the dark value of theme.css, so the variant has to declare the dark value again.
    it.each(variants)('%s keeps the dark value of every token it overrides in :root', (file) => {
        const css = read(file);
        const defaultDark = blockTokens(read('theme.css'), DARK);
        const variantDark = blockTokens(css, DARK);
        const missing = [...blockTokens(css, ROOT)].filter((t) => defaultDark.has(t) && !variantDark.has(t));
        expect(missing).toEqual([]);
    });
});

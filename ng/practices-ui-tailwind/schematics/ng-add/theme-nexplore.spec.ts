import { describe, expect, it } from '@jest/globals';
import { readFileSync } from 'fs';
import { resolve } from 'path';

it('keeps links and change summaries readable on tinted KTBE surfaces', () => {
    const color = palette('theme-ktbe.css', false);
    for (const role of ['link', 'primary', 'muted-foreground', 'success']) {
        const background = luminance(color('muted'));
        const text = luminance(color(role));
        expect((background + 0.05) / (text + 0.05)).toBeGreaterThanOrEqual(4.5);
    }
});

function declarations(file: string, dark: boolean): Record<string, string> {
    const css = readFileSync(resolve(__dirname, '../../src', file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const tokens: Record<string, string> = {};
    for (const [, selector, block] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        const rule = selector.split(';').pop()?.trim();
        if (rule !== ':root' && !(dark && rule?.startsWith('.dark'))) continue;
        for (const [, name, value] of block.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) tokens[name] = value.trim();
    }
    return tokens;
}

function palette(file: string, dark: boolean) {
    const tokens = { ...declarations('theme.css', dark), ...declarations(file, dark) };
    function color(name: string, backdrop?: number[]): number[] {
        const value = tokens[name];
        const alias = /^var\(--([\w-]+)\)$/.exec(value);
        if (alias) return color(alias[1], backdrop);
        const mix = /^color-mix\(in srgb, var\(--([\w-]+)\) (\d+)%, transparent\)$/.exec(value);
        if (mix && backdrop) {
            const alpha = Number(mix[2]) / 100;
            return color(mix[1]).map((channel, index) => channel * alpha + backdrop[index] * (1 - alpha));
        }
        if (/^#[\da-f]{6}$/i.test(value))
            return value
                .slice(1)
                .match(/../g)!
                .map((hex) => parseInt(hex, 16));
        if (value?.startsWith('rgba(') && backdrop) {
            const channels = value.slice(5, -1).split(',').map(Number);
            const alpha = channels[3];
            return backdrop.map((channel, index) => channels[index] * alpha + channel * (1 - alpha));
        }
        throw new Error(`Unresolved colour --${name}: ${value}`);
    }
    return color;
}

function luminance(rgb: number[]): number {
    const [red, green, blue] = rgb.map((channel) => {
        const srgb = channel / 255;
        return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

const backgrounds: Record<string, string[]> = {
    foreground: ['background', 'surface', 'surface-subtle', 'surface-hover', 'input-background', 'input-disabled'],
    'surface-foreground': ['surface', 'surface-hover'],
    'surface-inverse-foreground': ['surface-inverse', 'surface-inverse-hover', 'surface-inverse-overlay'],
    'primary-foreground': ['primary', 'primary-hover'],
    'secondary-foreground': ['secondary', 'secondary-hover', 'secondary-subtle', 'secondary-tint'],
    'accent-foreground': ['accent', 'accent-strong'],
    'muted-foreground': ['muted', 'surface', 'surface-subtle'],
    'muted-foreground-subtle': ['muted', 'surface'],
    'muted-foreground-solid': ['muted', 'surface'],
    'destructive-foreground': ['destructive', 'destructive-hover'],
    'success-foreground': ['success'],
    'button-primary-foreground': ['button-primary'],
    'button-default-foreground': ['button-default'],
    destructive: ['surface'],
    success: ['surface', 'success-subtle'],
    input: ['input-background'],
    'input-placeholder': ['input-background'],
    link: ['surface', 'background'],
    'link-hover': ['surface', 'background'],
    ring: ['surface'],
    'border-strong': ['surface'],
};

it('distinguishes navigation selection, links and primary actions in Nexplore dark mode', () => {
    const color = palette('theme-nexplore.css', true);
    expect(new Set(['primary', 'link', 'button-primary'].map((role) => color(role).join(','))).size).toBe(3);
});

describe.each([
    ['theme-nexplore.css', 'light'],
    ['theme-nexplore.css', 'dark'],
    ['theme-ktbe.css', 'dark'],
    ['theme.css', 'dark'],
])('%s %s contrast', (file, mode) => {
    const color = palette(file, mode === 'dark');
    if (mode === 'dark') {
        it('places cards above the page and lifts hovered cards', () => {
            expect(luminance(color('surface'))).toBeGreaterThan(luminance(color('surface-subtle')));
            expect(luminance(color('surface-hover'))).toBeGreaterThan(luminance(color('surface')));
        });
    }
    for (const [foreground, surfaces] of Object.entries(backgrounds)) {
        const minimum = ['ring', 'border-strong'].includes(foreground) ? 3 : 4.5;
        for (const background of surfaces) {
            const base = color(background, color('surface'));
            const first = luminance(color(foreground, base));
            const second = luminance(base);
            const ratio = (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
            it(`${foreground} on ${background}: ${ratio.toFixed(2)}:1`, () => {
                expect(ratio).toBeGreaterThanOrEqual(minimum);
            });
        }
    }
});

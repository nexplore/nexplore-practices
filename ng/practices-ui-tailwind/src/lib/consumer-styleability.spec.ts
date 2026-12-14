import { describe, expect, it } from '@jest/globals';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import * as fs from 'fs';
import * as path from 'path';
import postcss, { AtRule, Declaration, Root, Rule } from 'postcss';
import { compile } from 'tailwindcss';
import { PuiButtonDirective } from './button/button.directive';
import { PuiComboboxComponent } from './combobox/combobox.component';
import { PuiColumnComponent } from './table/column/column.component';
import { PuiTableComponent } from './table/layout/table.component';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

interface MatchedRule {
    layer: string | null;
    selector: string;
    props: Record<string, { value: string; important: boolean }>;
}

function collectLayerRules(root: Root): { layerOrder: string[]; rules: MatchedRule[] } {
    const layerOrder: string[] = [];
    const rules: MatchedRule[] = [];

    function visit(node: Root | AtRule, currentLayer: string | null) {
        node.each((child) => {
            if (child.type === 'atrule') {
                if (child.name === 'layer') {
                    if (!child.nodes || child.nodes.length === 0) {
                        for (const name of child.params.split(',').map((s) => s.trim())) {
                            if (name && !layerOrder.includes(name)) layerOrder.push(name);
                        }
                    } else {
                        const layerName = child.params.trim();
                        if (layerName && !layerOrder.includes(layerName)) layerOrder.push(layerName);
                        visit(child, layerName);
                    }
                } else {
                    visit(child, currentLayer);
                }
            } else if (child.type === 'rule') {
                const props: Record<string, { value: string; important: boolean }> = {};
                child.each((decl) => {
                    if (decl.type === 'decl') {
                        props[(decl as Declaration).prop] = {
                            value: (decl as Declaration).value,
                            important: Boolean((decl as Declaration).important),
                        };
                    }
                });
                rules.push({
                    layer: currentLayer,
                    selector: (child as Rule).selector,
                    props,
                });
            }
        });
    }

    visit(root, null);
    return { layerOrder, rules };
}

/**
 * Resolves a CSS property across matched rules honoring CSS Cascade Layers:
 * - Unlayered normal rules beat any layered normal rule.
 * - Between two layered normal rules, the later layer in `layerOrder` wins regardless of selector specificity.
 */
function resolveCascadedProp(
    layerOrder: string[],
    matched: MatchedRule[],
    prop: string,
): { layer: string | null; selector: string; value: string } | null {
    let winner: { layer: string | null; rank: number; selector: string; value: string } | null = null;
    for (const rule of matched) {
        const decl = rule.props[prop];
        if (!decl) continue;
        // Normal declarations: higher layer rank wins (unlayered = Infinity)
        const rank = rule.layer === null ? Number.POSITIVE_INFINITY : layerOrder.indexOf(rule.layer);
        if (!winner || rank >= winner.rank) {
            winner = { layer: rule.layer, rank, selector: rule.selector, value: decl.value };
        }
    }
    return winner ? { layer: winner.layer, selector: winner.selector, value: winner.value } : null;
}

describe('consumer styleability via CSS layers', () => {
    it('keeps host classes clean and lets consumer px-6 and bg-accent beat button, table, table cell and combobox defaults', async () => {
        @Component({
            imports: [PuiButtonDirective, PuiComboboxComponent, PuiTableComponent, PuiColumnComponent],
            template: `
                <button puiButton variant="primary" class="px-6 bg-accent">Save</button>
                <pui-table class="px-6 bg-accent" [data]="rows()">
                    <pui-column name="name" label="Name" />
                </pui-table>
                <pui-combobox class="px-6 bg-accent" [items]="items()" />
            `,
        })
        class HostComponent {
            readonly items = signal(['One', 'Two']);
            readonly rows = signal([{ name: 'Cell' }]);
        }

        TestBed.configureTestingModule({});
        const fixture = TestBed.createComponent(HostComponent);
        await fixture.whenStable();

        const button = fixture.nativeElement.querySelector('button') as HTMLElement;
        const table = fixture.nativeElement.querySelector('pui-table') as HTMLElement;
        const cell = fixture.nativeElement.querySelector('td') as HTMLElement;
        const combobox = fixture.nativeElement.querySelector('pui-combobox') as HTMLElement;

        // 1. Hosts carry ONLY their single stable pui-* class plus consumer classes (no raw utility classes from lib)
        expect(Array.from(button.classList).sort()).toEqual(['bg-accent', 'pui-button', 'px-6']);
        expect(button.getAttribute('data-variant')).toBe('primary');

        expect(Array.from(table.classList).sort()).toEqual(['bg-accent', 'pui-table', 'px-6']);
        expect(Array.from(cell.classList)).toEqual(['pui-cell']);

        expect(Array.from(combobox.classList).sort()).toEqual(['bg-accent', 'pui-combobox', 'px-6']);

        // 2. Compile the real Tailwind CSS 4 bundle for styles.css + consumer utilities px-6 & bg-accent
        const srcDir = path.resolve(__dirname, '..');
        const twPkgDir = path.dirname(require.resolve('tailwindcss/package.json'));
        const stylesCss = fs.readFileSync(path.join(srcDir, 'styles.css'), 'utf8');
        const compiler = await compile(stylesCss, {
            loadStylesheet: async (id: string, base: string) => {
                if (id === 'tailwindcss') {
                    const twEntry = path.join(twPkgDir, 'index.css');
                    return { path: twEntry, base: twPkgDir, content: fs.readFileSync(twEntry, 'utf8') };
                }
                const resolved = path.resolve(base || srcDir, id);
                return { path: resolved, base: path.dirname(resolved), content: fs.readFileSync(resolved, 'utf8') };
            },
        });
        const compiledCss = compiler.build(['px-6', 'bg-accent']);

        const { layerOrder, rules } = collectLayerRules(postcss.parse(compiledCss));

        for (const selector of ['textarea.pui-input', '.pui-feedback-note textarea']) {
            const textarea = rules.filter((rule) => rule.selector === selector);
            expect(resolveCascadedProp(layerOrder, textarea, 'field-sizing')).toMatchObject({
                value: 'content',
                layer: 'components',
            });
        }

        for (const selector of [
            '.pui-calendar-flyout > .pui-calendar',
            '.pui-combobox-panel',
            'select.pui-select::picker(select)',
            '.pui-split-menu',
            '.pui-toolbar-menu',
            '.pui-column-visibility-menu__menu',
            '.pui-menubar-popup',
            '.pui-feedback-notice',
            '.pui-feedback-popover',
        ]) {
            const surface = rules.filter((rule) => rule.selector === selector);
            for (const [property, value] of Object.entries({
                'background-color': 'var(--surface)',
                color: 'var(--surface-foreground)',
                'border-radius': 'var(--radius-size-surface-md)',
                'box-shadow': 'var(--elevation-overlay)',
            })) {
                expect(resolveCascadedProp(layerOrder, surface, property)).toMatchObject({
                    selector,
                    value,
                    layer: 'components',
                });
            }
        }

        // Cascade layer order puts components strictly before utilities
        const compIdx = layerOrder.indexOf('components');
        const utilIdx = layerOrder.indexOf('utilities');
        expect(compIdx).toBeGreaterThanOrEqual(0);
        expect(utilIdx).toBeGreaterThan(compIdx);

        // Verify lib component rules live inside @layer components with no !important
        const componentMatches = (prefix: string) =>
            rules.filter((r) => r.selector.split(',').some((s) => s.trim().startsWith(prefix)));

        for (const libSelector of ['.pui-button', '.pui-table', '.pui-cell', '.pui-combobox']) {
            const libRules = componentMatches(libSelector);
            expect(libRules.length).toBeGreaterThan(0);
            for (const rule of libRules) {
                expect(rule.layer).toBe('components');
                for (const decl of Object.values(rule.props)) {
                    expect(decl.important).toBe(false);
                }
            }
        }

        // Verify consumer utilities live in @layer utilities
        const px6Rules = rules.filter((r) => r.selector.trim() === '.px-6');
        const bgAccentRules = rules.filter((r) => r.selector.trim() === '.bg-accent');
        expect(px6Rules.length).toBeGreaterThan(0);
        expect(bgAccentRules.length).toBeGreaterThan(0);
        expect(px6Rules.every((r) => r.layer === 'utilities')).toBe(true);
        expect(bgAccentRules.every((r) => r.layer === 'utilities')).toBe(true);

        // 3. Prove cascade resolution: consumer px-6 & bg-accent win over every component default
        const buttonMatched = [
            ...rules.filter(
                (r) =>
                    r.selector.trim() === '.pui-button' || r.selector.trim() === ".pui-button[data-variant='primary']",
            ),
            ...px6Rules,
            ...bgAccentRules,
        ];
        expect(resolveCascadedProp(layerOrder, buttonMatched, 'padding-inline')).toMatchObject({
            layer: 'utilities',
            selector: '.px-6',
        });
        expect(resolveCascadedProp(layerOrder, buttonMatched, 'background-color')).toMatchObject({
            layer: 'utilities',
            selector: '.bg-accent',
        });

        const cellMatched = [...rules.filter((r) => r.selector.trim() === '.pui-cell'), ...px6Rules, ...bgAccentRules];
        expect(resolveCascadedProp(layerOrder, cellMatched, 'padding-inline')).toMatchObject({
            layer: 'utilities',
            selector: '.px-6',
        });
        expect(resolveCascadedProp(layerOrder, cellMatched, 'background-color')).toMatchObject({
            layer: 'utilities',
            selector: '.bg-accent',
        });

        const comboboxMatched = [
            ...rules.filter((r) => r.selector.trim() === '.pui-combobox'),
            ...px6Rules,
            ...bgAccentRules,
        ];
        expect(resolveCascadedProp(layerOrder, comboboxMatched, 'padding-inline')).toMatchObject({
            layer: 'utilities',
            selector: '.px-6',
        });
        expect(resolveCascadedProp(layerOrder, comboboxMatched, 'background-color')).toMatchObject({
            layer: 'utilities',
            selector: '.bg-accent',
        });
    });
});

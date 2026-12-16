import { expect, test } from '@jest/globals';
import { componentInventory, groupRating, readinessLabels } from './component-index';
import { features, matchesFeature } from './features';
import { guidance } from './guidance';
import { sizes, counts, tasks, recommend } from './recommend';

test('only reviewed components are stable and every part contributes to the guide rating', () => {
    for (const item of features) {
        const parts = componentInventory.filter((part) => part.name === item.name);
        if (!parts.length) continue;
        expect(item.readiness === 'stable').toBe(parts.every((part) => part.readiness === 'stable'));
        if (item.readiness === 'deprecated') {
            expect(item.replacement).not.toBe(item.name);
            expect(features.find((target) => target.name === item.replacement)?.readiness).toMatch(
                /^(preview|stable)$/
            );
        }
    }
    expect(features.find((item) => item.name === 'Step box')?.readiness).toBe('stable');
    expect(features.find((item) => item.name === 'Bulk review')?.readiness).toBe('experimental');
    expect(features.find((item) => item.name === 'Choosing a control')?.readiness).toBeUndefined();
});

test('group ratings retain the strongest warning regardless of order', () => {
    const preview = groupRating({ readiness: 'stable' }, { readiness: 'preview' });
    expect(preview.readiness).toBe('preview');
    const experimental = groupRating({ readiness: 'experimental' }, preview);
    expect(experimental.readiness).toBe('experimental');
    const deprecated = { readiness: 'deprecated', replacement: 'Step box' } as const;
    expect(groupRating(experimental, deprecated)).toEqual(deprecated);
    expect(groupRating(deprecated, experimental)).toEqual(deprecated);
});

test('readiness searches include variants and exclude unrated guides', () => {
    for (const readiness of Object.keys(readinessLabels)) {
        expect(features.filter((item) => matchesFeature(item, readiness.toUpperCase()))).toEqual(
            features.filter((item) => item.readiness === readiness)
        );
    }
    expect(features.filter((item) => item.group === 'Form controls').every((item) => item.readiness)).toBe(true);
});

test('each guide has distinct, working alternatives', () => {
    const names = features.map((item) => item.name);
    expect(Object.keys(guidance).sort()).toEqual(names.sort());
    for (const [name, advice] of Object.entries(guidance)) {
        expect(new Set([name, ...advice.related]).size).toBe(advice.related.length + 1);
        expect(names).toEqual(expect.arrayContaining(advice.related));
        expect(advice.use.trim()).not.toBe('');
        expect(advice.caution.trim()).not.toBe('');
        expect(advice.avoid.trim()).not.toBe('');
    }
});

test('finds nested parts by public class and selector', () => {
    for (const term of ['PuiColumnResizeHandleComponent', 'pui-column-resize-handle', 'column resize handle']) {
        expect(features.filter((item) => matchesFeature(item, term)).map((item) => item.name)).toEqual([
            'Native table',
        ]);
    }
});

test('only a few picks from a searchable list suggest chips', () => {
    for (const size of sizes)
        for (const count of counts)
            for (const task of tasks) {
                const answer = recommend(size, count, task);
                expect(guidance[answer.name]).toBeDefined();
                if (answer.name === 'Multiselect combobox') {
                    expect([size, count, task]).toEqual(['Needs search', 'A few', 'Choose values']);
                }
            }
    expect(recommend('Needs search', 'A few', 'Choose values').name).toBe('Multiselect combobox');
    expect(recommend('Needs search', 'Many', 'Choose values').name).toBe('Bulk selection');
    expect(recommend('At a glance', 'One', 'Choose values').name).toBe('Radio button group');
});

test('each feature has one identity for bookmarks, commands and workspace tabs', () => {
    expect(new Set(features.map((feature) => feature.name)).size).toBe(features.length);
});

test('the standalone portal warns about the layout change in every feature picker', () => {
    const portal = features.find((feature) => feature.route === '/portal-shell');
    expect(portal?.name).toMatch(/changes layout/i);
});

test('every catalog entry opens a distinct example instead of the note editor', () => {
    const routes = features.map((item) => item.route);
    expect(new Set(routes).size).toBe(features.length);
    expect(features.find((item) => item.name === 'Swipe actions')).toMatchObject({
        route: '/swipe-actions',
        demo: 'mobile',
    });
    expect(features.filter((item) => matchesFeature(item, 'calendar toolbar')).map((item) => item.name)).toEqual([
        'Calendar',
    ]);
});

test('form controls have their own examples separate from concepts', () => {
    const controls = features.filter((feature) => feature.group === 'Form controls');
    expect(features.filter((item) => item.group === 'Form concepts').map((item) => item.route)).toEqual([
        '/choosing-a-control',
        '/form-elements',
        '/form-with-hide-invalid',
    ]);
    expect(controls.map((item) => item.route)).toEqual(
        expect.arrayContaining([
            '/combobox',
            '/multiselect-combobox',
            '/date-input',
            '/file-input',
            '/select',
            '/calendar',
            '/text-input',
            '/checkbox-group',
            '/radio-button-group',
        ])
    );
    for (const control of controls) {
        expect(control.family).toBeTruthy();
        expect(control.route).toMatch(/^\/[\w-]+$/);
    }
});

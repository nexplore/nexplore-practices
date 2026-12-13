import { expect, test } from '@jest/globals';
import { features } from './features';

test('each feature has one identity for bookmarks, commands and workspace tabs', () => {
    expect(new Set(features.map((feature) => feature.name)).size).toBe(features.length);
});

test('form controls open their demos directly from the catalog', () => {
    const controls = features.filter((feature) => feature.group === 'Form controls');
    expect(controls).toContainEqual(expect.objectContaining({ name: 'Signal Forms', route: '/form-elements' }));
    for (const control of controls) {
        expect(control.route).toMatch(/^\/[\w-]+$/);
    }
});

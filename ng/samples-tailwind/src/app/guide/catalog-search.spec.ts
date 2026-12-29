import { expect, test } from '@jest/globals';
import { bookmarkTargets, exactFeature, guideQuery, libraryQuestion, searchGuide, symbolsFor } from './catalog-search';
import { catalog } from './features';
import { componentInventory } from './component-index';

const names = (term: string) => searchGuide(term).map((item) => item.name);
test('opens the canonical entry for every guide name, live route and public part', () => {
    for (const item of catalog) {
        expect(exactFeature(item.name)).toBe(item);
        expect(exactFeature(item.route)).toBe(item);
        expect(searchGuide(item.name)[0]).toBe(item);
    }
    for (const { key, name } of componentInventory) expect(exactFeature(key)?.name).toBe(name);
    expect(symbolsFor(searchGuide('Multiselect combobox')[0])).toContain('PuiComboboxComponent');
    expect(symbolsFor(searchGuide('Text area')[0])).toContain('PuiInputDirective');
});

test('uses the guide index for selectors, natural terms and comparisons in the requested order', () => {
    expect(names('What inputs does pui-combobox have?')).toEqual(['Combobox']);
    expect(names('Compare Select vs Combobox')).toEqual(['Select', 'Combobox']);
    expect(names('Combobox and Select')).toEqual(['Combobox', 'Select']);
    expect(names('pui-chat-markdown')).toEqual(['Agent chat']);
    expect(names('chat API')).toEqual(['Agent chat']);
    expect(names('Can I search using a dropdown?')).toEqual(['Combobox']);
    expect(names('How do I install the combobox?')).toEqual(['Combobox']);
    expect(names('PuiMcpAppFrameComponent')).toEqual(['MCP app']);
    expect(names('How do I use [puiButton]?')[0]).toBe('Buttons');
    expect(names('a searchable dropdown')[0]).toBe('Combobox');
    expect(names('Which input lets me select a date?')[0]).toBe('Date input');
    expect(names('show me a table')[0]).toBe('Native table');
    expect(names('checkbox')[0]).toBe('Checkboxes');
    expect(names('form controls')).toEqual(
        catalog.filter((item) => item.group === 'Form controls').map((item) => item.name)
    );
    expect(names('zzzz-not-a-guide-name')).toEqual([]);
    expect(names('  ')).toEqual([]);
});

test('distinguishes general setup and discovery questions from a component reference', () => {
    for (const question of [
        'What is Practices UI?',
        'Which Angular version is supported?',
        'Which version of Angular do I need?',
        'What’s in the app?',
        'Show me available components',
        'How do I set up this library?',
        'What components are available?',
    ]) {
        expect(libraryQuestion(question)).toBe(true);
        expect(names(question)).toEqual([]);
    }
    expect(libraryQuestion('How do I set up a guide?')).toBe(true);
    expect(libraryQuestion('How do I use the button component?')).toBe(false);
    expect(names('Button CSS tokens')).toEqual(['Buttons']);
});

test('tolerates a single typo for reads and resolves contextual questions without redirecting named searches', () => {
    for (const term of ['comobox', 'combbobox', 'comobbox', 'comboxx', 'zzzz']) {
        const match = names(term);
        if (term === 'comboxx' || term === 'zzzz') expect(match).toEqual([]);
        else expect(match).toEqual(['Combobox']);
        expect(exactFeature(term)).toBeUndefined();
        expect(bookmarkTargets(term)).toEqual([]);
    }
    const page = exactFeature('Combobox');
    expect(guideQuery('What inputs does this component have?', page)).toBe('Combobox inputs');
    expect(guideQuery('CSS tokens', page)).toBe('Combobox css tokens');
    expect(guideQuery('Button inputs', page)).toBe('Button inputs');
    expect(guideQuery('page', page)).toBe('Combobox');
    expect(guideQuery('outputs')).toBe('outputs');
});
test('refuses fuzzy, mixed or external targets for navigation and bookmarks', () => {
    expect(bookmarkTargets('Tabs and Buttons, Tabs').map((item) => item.name)).toEqual(['Tabs', 'Buttons']);
    expect(bookmarkTargets('Form controls')).toEqual(catalog.filter((item) => item.group === 'Form controls'));
    for (const unsafe of [
        'Buttons and unavailable',
        'not here',
        '/buttons?next=external',
        'https://example.org/buttons',
        '/../buttons',
        'a searchable dropdown',
        ' ',
    ]) {
        expect(bookmarkTargets(unsafe)).toEqual([]);
        expect(exactFeature(unsafe)).toBeUndefined();
    }
});

import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { providePracticesTailwind, PuiActionRegistry } from '@nexplore/practices-ui-tailwind';
import { PuiMcpAppBridge } from '@nexplore/practices-ui-tailwind/mcp-app';
import { InventoryView } from './inventory-view';
import { InventoryComparison, StockLookup } from './inventory-comparison';
import { listInventory, matching } from './inventory.tool';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

it('finds quantities by plural product names without broadening a publication request', async () => {
    const ctx = { signal: new AbortController().signal, origin: 'agent-mcp' as const };
    for (const [query, name] of [
        [' PENCILS ', 'Pencil'],
        ['notebooks', 'Notebook'],
        ['brushes', 'Brush'],
        ['storage boxes', 'Storage box'],
        ['pens', 'Fountain pen'],
    ]) {
        const { items } = await listInventory.run({ query }, ctx);
        expect(items.map((item) => item.name)).toEqual([name]);
        expect(matching(query)).toEqual([]);
    }
    expect((await listInventory.run({ query: 'Clips' }, ctx)).items).toHaveLength(1);
    expect((await listInventory.run({ query: 'Clipss' }, ctx)).items).toHaveLength(0);
});

it('keeps the filter attached to its Signal Form and shows one validation message in the embedded inventory', async () => {
    const inventory = await listInventory.run(
        { query: '' },
        { signal: new AbortController().signal, origin: 'agent-mcp' }
    );
    const toolInput = signal({ query: 'Ink' });
    const toolResult = signal<{ structuredContent: unknown }>({ structuredContent: inventory });
    TestBed.configureTestingModule({
        providers: [providePracticesTailwind(), { provide: PuiMcpAppBridge, useValue: { toolInput, toolResult } }],
    });
    const fixture = TestBed.createComponent(InventoryView);
    await fixture.whenStable();
    const host = fixture.nativeElement;
    const box: HTMLInputElement = host.querySelector('input');
    expect(box.value).toBe('Ink');
    expect(box.dataset['origin']).toBe('agent');
    expect(host.querySelector('tbody').textContent).toContain('Ink');
    expect(host.querySelector('[role=status]').textContent).toContain('1 product');
    expect(host.querySelector('[role=status]').textContent).toContain('33 units');
    const filter = async (value: string) => {
        box.value = value;
        box.dispatchEvent(new Event('input', { bubbles: true }));
        box.dispatchEvent(new Event('blur'));
        await fixture.whenStable();
    };
    await filter('Pen');
    expect(box.dataset['origin']).toBeUndefined();
    expect(host.querySelectorAll('tbody tr')).toHaveLength(4);
    toolInput.set({ query: 'Ink' });
    await fixture.whenStable();
    expect(box.value).toBe('Pen');
    await filter('x'.repeat(41));
    expect(host.textContent.match(/Enter at most 40 characters\./g)).toHaveLength(1);
    await filter('');
    expect(host.querySelectorAll('tbody tr')).toHaveLength(24);
    expect(host.querySelector('[role=status]').textContent).toContain('653 units');
    await filter('Pencil');
    expect(host.querySelector('[role=status]').textContent).toContain('2 products');
    expect(host.querySelector('[role=status]').textContent).toContain('59 units');
    await filter('pencils');
    expect(host.querySelectorAll('tbody tr')).toHaveLength(1);
    expect(host.querySelector('[role=status]').textContent).toContain('27 units');
    await filter('Envelope');
    expect(host.querySelector('[role=status]').textContent).toMatch(/\b1 unit\b/);
    await filter('No matches');
    expect(host.querySelector('[role=status]').textContent).toContain('0 units');
    toolResult.set({ structuredContent: {} });
    await fixture.whenStable();
    expect(host.querySelector('[role=alert]').textContent).toContain('invalid');
});

it('shows live comparison examples without adding page shortcuts or opening a connection', async () => {
    TestBed.configureTestingModule({ providers: [providePracticesTailwind()] });
    const action = TestBed.createComponent(StockLookup);
    const preview = TestBed.createComponent(InventoryComparison);
    await action.whenStable();
    await preview.whenStable();
    const card: HTMLElement = action.nativeElement;
    const sample: HTMLElement = preview.nativeElement;
    card.querySelector('button')?.click();
    await action.whenStable();
    expect(card.querySelector('[role=status]')?.textContent).toContain('8 in stock');
    const filter = sample.querySelector<HTMLInputElement>('input[type=search]');
    if (!filter) throw new Error('Expected a filter in the embedded example');
    expect(filter.value).toBe('book');
    expect(sample.querySelectorAll('tbody tr')).toHaveLength(2);
    filter.value = 'sketch';
    filter.dispatchEvent(new Event('input', { bubbles: true }));
    await preview.whenStable();
    expect(sample.querySelectorAll('tbody tr')).toHaveLength(1);
    expect(sample.querySelector('tbody')?.textContent).toContain('Sketchbook');
    expect(TestBed.inject(PuiActionRegistry).shortcuts()).toHaveLength(0);
});

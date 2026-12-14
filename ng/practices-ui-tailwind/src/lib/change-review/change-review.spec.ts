import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PuiChangeItemComponent, PuiChangeSetComponent } from './change-review';
import { expect, test } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { PuiDraftBatch } from './drafts';
import { PuiDiffComponent, reviewFields, reviewPreview } from './diff';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

@Component({
    selector: 'test-review',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiChangeItemComponent, PuiChangeSetComponent],
    template: `
        <pui-change-set heading="Shortcuts">
            <pui-change-item name="Grid" kind="update" [(included)]="included" [action]="{label: 'Edit Grid'}">
                <span>Custom preview</span>
                <button slot="action" (click)="inspected = true">Inspect</button>
            </pui-change-item>
            <button slot="actions">Apply</button>
        </pui-change-set>
    `,
})
class ReviewHost {
    included = false;
    inspected = false;
}

test('selection, inspection and disclosure act independently', () => {
    const fixture = TestBed.createComponent(ReviewHost);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    host.querySelector('input')?.click();
    expect(fixture.componentInstance.included).toBe(true);
    host.querySelector<HTMLButtonElement>('pui-change-item > button')?.click();
    expect(fixture.componentInstance.inspected).toBe(true);
    expect(host.querySelector('details')?.open).toBe(false);
    expect(host.querySelector('details')?.textContent).toContain('Custom preview');
    expect(host.querySelector('footer')?.textContent).toContain('Apply');
    expect(host.querySelector('[aria-label="Edit Grid"]')).toBeNull();
});

test.each([
    ['add', 'Add', '+'],
    ['update', 'Update', '↻'],
    ['remove', 'Remove', '−'],
])('keeps the %s operation accessible beside the title', (kind, label, symbol) => {
    const fixture = TestBed.createComponent(PuiChangeItemComponent);
    fixture.componentRef.setInput('name', 'Grid');
    fixture.componentRef.setInput('kind', kind);
    fixture.componentRef.setInput('included', false);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('summary [title]')?.getAttribute('title')).toBe(label);
    expect(host.querySelector('summary [title] [aria-hidden]')?.textContent).toBe(symbol);
    expect(host.querySelector('summary .sr-only')?.textContent).toBe(label);
    expect(host.querySelector('input')?.getAttribute('aria-label')).toContain(label);
    expect(host.querySelector('summary del')?.textContent).toBe(kind === 'remove' ? 'Grid' : undefined);
});

test('previews provider data without form metadata', () => {
    expect(reviewPreview(12)).toEqual([{ kind: 'count', count: 12 }]);
    expect(reviewPreview('Title changed')).toEqual([{ kind: 'note', text: 'Title changed' }]);
    const field = { label: 'Title', from: 'Tables', to: 'Grid table' };
    expect(reviewPreview([field])).toEqual([{ ...field, kind: 'value' }]);
});

test('removals need explicit selection and cannot be edited', () => {
    const batch = new PuiDraftBatch([
        { id: 'new', kind: 'add', proposed: 'Grid table' },
        { id: 'old', kind: 'remove', original: 'Native table' },
    ]);
    expect(batch.selected().map((item) => item.id)).toEqual(['new']);
    batch.include('new', false);
    batch.include('old', true);
    expect(batch.selected().map((item) => item.id)).toEqual(['old']);
    expect(() => batch.edit('old')).toThrow();
    expect(() => new PuiDraftBatch([...batch.items(), ...batch.items()])).toThrow();
});

test('isolates nested working copies and rejects cancelled or superseded edits', () => {
    const original = { labels: ['Tables'] };
    const batch = new PuiDraftBatch([{ id: 'grid', kind: 'update', original, proposed: original }]);
    const copy = (item: typeof original) => ({ labels: [...item.labels] });
    const cancelled = batch.edit('grid', copy);
    cancelled.model().labels.push('Discard');
    cancelled.cancel();
    expect(() => cancelled.update()).toThrow();
    const first = batch.edit('grid', copy);
    const stale = batch.edit('grid', copy);
    first.model.set({ labels: ['Grid table'] });
    first.update();
    first.model().labels.push('Later');
    expect(() => stale.update()).toThrow();
    expect(batch.selected()[0]).toMatchObject({
        original: { labels: ['Tables'] },
        proposed: { labels: ['Grid table'] },
    });
});

test('only previews declared values present on both sides', () => {
    interface Badge {
        name: string;
        company?: string;
        visible: boolean;
    }
    expect(
        reviewFields<Badge>(
            { name: 'A', company: 'Private', visible: false },
            { name: 'B', visible: true },
            {
                company: { label: 'Company' },
                visible: {
                    label: 'Company visibility',
                    kind: 'status',
                    format: (value) => (value ? 'Shown' : 'Hidden'),
                },
            },
        ),
    ).toEqual([{ label: 'Company visibility', kind: 'status', from: 'Hidden', to: 'Shown' }]);
});

test('renders text runs as literal text and supports count-only previews', () => {
    const fixture = TestBed.createComponent(PuiDiffComponent);
    fixture.componentRef.setInput('change', {
        kind: 'text',
        runs: [
            { kind: 'delete', text: '<img>' },
            { kind: 'insert', text: 'New' },
        ],
    });
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('img')).toBeNull();
    expect(element.querySelector('del')?.textContent).toBe('<img>');
    expect(element.querySelector('ins')?.textContent).toBe('New');
    fixture.componentRef.setInput('change', { kind: 'count', count: 12 });
    fixture.detectChanges();
    expect(element.textContent?.trim()).toBe('12 properties changed');
});

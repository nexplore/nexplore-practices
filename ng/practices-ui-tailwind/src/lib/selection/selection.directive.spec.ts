import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { afterEach, describe, expect, it } from '@jest/globals';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SELECTION_CONFIG } from './selection.config';
import { PuiSelectableDirective, PuiSelectionDirective } from './selection.directive';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

interface Item {
    id: number;
    name: string;
}

const ITEMS: Item[] = [
    { id: 1, name: 'One' },
    { id: 2, name: 'Two' },
    { id: 3, name: 'Three' },
];

describe('PuiSelectionDirective', () => {
    afterEach(() => {
        TestBed.resetTestingModule();
    });

    it('compares items by selectionComparisonKey and global SELECTION_CONFIG across reloaded references', async () => {
        @Component({
            imports: [PuiSelectionDirective, PuiSelectableDirective],
            template: `<ul
                puiSelection
                selectionMode="multi"
                [selectionComparisonKey]="key()"
                [(selectedItems)]="selected"
            >
                @for (item of items(); track item.id) {
                    <li puiSelectable [selectable]="item">{{ item.name }}</li>
                }
            </ul>`,
        })
        class HostComponent {
            readonly key = signal<string | ((item: unknown) => unknown) | undefined>('id');
            readonly items = signal<Item[]>([
                { id: 1, name: 'One' },
                { id: 2, name: 'Two' },
            ]);
            readonly selected = signal<Item[] | null | undefined>([{ id: 1, name: 'One' }]);
        }

        TestBed.configureTestingModule({
            providers: [
                {
                    provide: SELECTION_CONFIG,
                    useValue: { defaultSelectionComparisonKey: (item: unknown) => (item as Item)?.id ?? item },
                },
            ],
        });
        const fixture = TestBed.createComponent(HostComponent);
        await fixture.whenStable();

        const selection = fixture.debugElement.children[0].injector.get(PuiSelectionDirective<Item>);
        const listItems = () => Array.from(fixture.nativeElement.querySelectorAll('li')) as HTMLElement[];

        // Reload with fresh object references
        fixture.componentInstance.items.set([
            { id: 1, name: 'One (reloaded)' },
            { id: 2, name: 'Two (reloaded)' },
        ]);
        await fixture.whenStable();

        expect(selection.hasSelectedItem({ id: 1, name: 'Different ref' })).toBe(true);
        expect(listItems()[0].getAttribute('aria-selected')).toBe('true');
        expect(listItems()[1].getAttribute('aria-selected')).toBe('false');

        // Removing per-instance key falls back to global SELECTION_CONFIG
        fixture.componentInstance.key.set(undefined);
        await fixture.whenStable();
        selection.toggle({ id: 1, name: 'New ref' });
        expect(fixture.componentInstance.selected()).toEqual([]);
    });

    it('supports programmatic selectAll input and nonFocusable in a list', async () => {
        @Component({
            imports: [PuiSelectionDirective, PuiSelectableDirective],
            template: `<ul
                puiSelection
                selectionMode="multi"
                [selectAll]="selectAllInput()"
                [(selectedItems)]="selected"
                (selectAllChange)="selectAllChanges.push($event)"
            >
                @for (item of items; track item.id) {
                    <li puiSelectable [selectable]="item" [nonFocusable]="nonFocusable()">{{ item.name }}</li>
                }
            </ul>`,
        })
        class HostComponent {
            readonly items = ITEMS;
            readonly selected = signal<Item[] | null | undefined>([]);
            readonly selectAllInput = signal<boolean | null>(null);
            readonly nonFocusable = signal(false);
            readonly selectAllChanges: boolean[] = [];
        }

        const fixture = TestBed.createComponent(HostComponent);
        await fixture.whenStable();

        const items = Array.from(fixture.nativeElement.querySelectorAll('li')) as HTMLElement[];
        expect(items[0].getAttribute('tabindex')).toBe('0');

        fixture.componentInstance.nonFocusable.set(true);
        await fixture.whenStable();
        expect(items[0].hasAttribute('tabindex')).toBe(false);

        fixture.componentInstance.selectAllInput.set(true);
        await fixture.whenStable();
        expect(fixture.componentInstance.selected()).toEqual(ITEMS);
        expect(fixture.componentInstance.selectAllChanges).toEqual([]);

        const selection = fixture.debugElement.children[0].injector.get(PuiSelectionDirective<Item>);
        selection.toggleAll(false);
        await fixture.whenStable();
        expect(fixture.componentInstance.selected()).toEqual([]);
        expect(fixture.componentInstance.selectAllChanges).toEqual([false]);
    });
});

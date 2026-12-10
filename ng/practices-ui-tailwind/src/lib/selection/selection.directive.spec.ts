import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { afterEach, describe, expect, it } from '@jest/globals';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { PuiTableBodyDirective } from '../table/body/table-body.directive';
import { PuiTableCellDirective } from '../table/cell/table-cell.directive';
import { PuiTableViewSourceDirective } from '../table/data-source/table-view-source.directive';
import { PuiTableHeadDirective } from '../table/head/table-head.directive';
import { PuiTableHeaderDirective } from '../table/header/table-header.directive';
import { PuiTableRowDirective } from '../table/row/table-row.directive';
import { TableViewSource } from '../table/table-view-source';
import { PuiTableDirective } from '../table/table.directive';
import { SELECTION_CONFIG } from './selection.config';
import { PuiSelectableDirective, PuiSelectionDirective } from './selection.directive';
import {
    PuiTableSelectableDirective,
    PuiTableSelectionCheckboxComponent,
    PuiTableSelectionDirective,
} from './table-selection.directive';
import { PuiSelectAllIndeterminateEvent, PuiSelectionMode } from './types';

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

const IMPORTS = [
    PuiTableDirective,
    PuiTableHeaderDirective,
    PuiTableBodyDirective,
    PuiTableHeadDirective,
    PuiTableRowDirective,
    PuiTableCellDirective,
    PuiTableViewSourceDirective,
    PuiSelectionDirective,
    PuiSelectableDirective,
    PuiTableSelectionDirective,
    PuiTableSelectableDirective,
    PuiTableSelectionCheckboxComponent,
];

function createViewSource() {
    return new TableViewSource<Item>({ columns: ['id', 'name'] }, () => of({ data: ITEMS, total: ITEMS.length }));
}

describe('PuiSelectionDirective', () => {
    afterEach(() => {
        TestBed.resetTestingModule();
    });

    it('supports two-way binding, keyboard, and screen-reader attributes in single selection mode', async () => {
        @Component({
            imports: IMPORTS,
            template: `<table
                puiTable
                [puiTableViewSource]="viewSource"
                selectionMode="single"
                [(selectedItem)]="selected"
            >
                <thead puiTableHeader>
                    <tr puiTableRow>
                        <th puiTableHead>Name</th>
                    </tr>
                </thead>
                <tbody puiTableBody>
                    @for (item of items; track item.id) {
                        <tr puiTableRow [selectable]="item">
                            <td puiTableCell>
                                {{ item.name }}
                                <button type="button" class="row-btn">Action</button>
                            </td>
                        </tr>
                    }
                </tbody>
            </table>`,
        })
        class HostComponent {
            readonly viewSource = createViewSource();
            readonly items = ITEMS;
            readonly selected = signal<Item | null | undefined>(ITEMS[1]);
        }

        TestBed.configureTestingModule({ providers: [provideTranslateService()] });
        const fixture = TestBed.createComponent(HostComponent);
        await fixture.whenStable();

        const table = fixture.nativeElement.querySelector('table') as HTMLElement;
        expect(table.getAttribute('role')).toBe('grid');
        expect(table.hasAttribute('aria-multiselectable')).toBe(false);

        const rows: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('tbody tr'));
        expect(rows[1].classList).toContain('pui-table-selectable');
        expect(rows[1].getAttribute('data-clickable')).toBe('true');
        expect(rows[1].getAttribute('data-state')).toBe('selected');
        expect(rows[1].getAttribute('aria-selected')).toBe('true');
        expect(rows[0].getAttribute('aria-selected')).toBe('false');
        expect(rows[0].getAttribute('tabindex')).toBe('0');
        expect(rows[0].getAttribute('aria-keyshortcuts')).toBe('Enter Space');
        expect(rows[0].getAttribute('title')).toBe('Practices.Labels_Table_SelectRow');
        expect(rows[0].querySelector('td')?.getAttribute('role')).toBe('gridcell');

        // Enter key selects the row
        const enterEvent = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });
        rows[0].dispatchEvent(enterEvent);
        await fixture.whenStable();
        expect(enterEvent.defaultPrevented).toBe(true);
        expect(fixture.componentInstance.selected()).toBe(ITEMS[0]);
        expect(rows[0].getAttribute('aria-selected')).toBe('true');

        // Space key deselects the row and prevents scrolling
        const spaceEvent = new KeyboardEvent('keydown', { key: ' ', cancelable: true });
        rows[0].dispatchEvent(spaceEvent);
        await fixture.whenStable();
        expect(spaceEvent.defaultPrevented).toBe(true);
        expect(fixture.componentInstance.selected()).toBeNull();
        expect(rows[0].getAttribute('aria-selected')).toBe('false');

        // Keydown on a focusable child inside the row does not toggle selection
        const childBtn = rows[0].querySelector('.row-btn') as HTMLButtonElement;
        const childEvent = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
        childBtn.dispatchEvent(childEvent);
        await fixture.whenStable();
        expect(fixture.componentInstance.selected()).toBeNull();

        // Selection from the parent is reflected
        fixture.componentInstance.selected.set(ITEMS[2]);
        await fixture.whenStable();
        expect(rows[2].getAttribute('data-state')).toBe('selected');
    });

    it('supports multi selection with pui-checkbox, selectAllChange, selectAllIndeterminate, and useClickableRows', async () => {
        @Component({
            imports: IMPORTS,
            template: `<table
                puiTable
                [puiTableViewSource]="viewSource"
                [selectionMode]="mode()"
                [useClickableRows]="useClickableRows()"
                [(selectedItems)]="selected"
                (selectAllChange)="selectAllChanges.push($event)"
                (selectAllIndeterminate)="indeterminateEvents.push($event)"
            >
                <thead puiTableHeader>
                    <tr puiTableRow>
                        @if (mode() === 'multi') {
                            <th puiTableHead [noPadding]="true">
                                <pui-table-selection-checkbox />
                            </th>
                        }
                        <th puiTableHead>Name</th>
                    </tr>
                </thead>
                <tbody puiTableBody>
                    @for (item of items; track item.id) {
                        <tr puiTableRow [selectable]="item">
                            @if (mode() === 'multi') {
                                <td puiTableCell [noPadding]="true">
                                    <pui-table-selection-checkbox />
                                </td>
                            }
                            <td puiTableCell>{{ item.name }}</td>
                        </tr>
                    }
                </tbody>
            </table>`,
        })
        class HostComponent {
            readonly viewSource = createViewSource();
            readonly items = ITEMS;
            readonly mode = signal<PuiSelectionMode>('multi');
            readonly useClickableRows = signal<boolean | undefined>(undefined);
            readonly selected = signal<Item[] | null | undefined>([ITEMS[0]]);
            readonly selectAllChanges: boolean[] = [];
            readonly indeterminateEvents: PuiSelectAllIndeterminateEvent<Item>[] = [];
        }

        TestBed.configureTestingModule({ providers: [provideTranslateService()] });
        const fixture = TestBed.createComponent(HostComponent);
        await fixture.whenStable();

        const table = fixture.nativeElement.querySelector('table') as HTMLElement;
        expect(table.getAttribute('aria-multiselectable')).toBe('true');

        const checkboxes: HTMLInputElement[] = Array.from(
            fixture.nativeElement.querySelectorAll('pui-table-selection-checkbox input[type="checkbox"]'),
        );
        expect(checkboxes.length).toBe(4);
        expect(checkboxes[0].getAttribute('aria-label')).toBe('Practices.Labels_Table_SelectAll');
        expect(checkboxes[1].getAttribute('aria-label')).toBe('Practices.Labels_Table_SelectRow');
        expect(checkboxes[0].checked).toBe(false);
        expect(checkboxes[0].indeterminate).toBe(true);
        expect(checkboxes[1].checked).toBe(true);

        // Rows are not clickable/focusable by default when checkboxes are present
        const rows: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('tbody tr'));
        expect(rows[0].hasAttribute('tabindex')).toBe(false);
        rows[2].click();
        await fixture.whenStable();
        expect(fixture.componentInstance.selected()).toEqual([ITEMS[0]]);

        // Select all via header checkbox
        checkboxes[0].click();
        await fixture.whenStable();
        expect(fixture.componentInstance.selected()).toEqual([ITEMS[0], ITEMS[1], ITEMS[2]]);
        expect(fixture.componentInstance.selectAllChanges).toEqual([true]);
        expect(checkboxes.map((c) => c.checked)).toEqual([true, true, true, true]);
        expect(checkboxes[0].indeterminate).toBe(false);

        // Deselecting a row after selectAll emits selectAllIndeterminate with allSelectedExcept
        checkboxes[3].click();
        await fixture.whenStable();
        expect(fixture.componentInstance.indeterminateEvents).toEqual([{ allSelectedExcept: [ITEMS[2]] }]);
        expect(checkboxes[0].checked).toBe(false);
        expect(checkboxes[0].indeterminate).toBe(true);

        // Enabling useClickableRows makes rows focusable/clickable and removes row checkboxes from tab order
        fixture.componentInstance.useClickableRows.set(true);
        await fixture.whenStable();
        expect(rows[0].getAttribute('tabindex')).toBe('0');
        expect(checkboxes[0].hasAttribute('tabindex')).toBe(false);
        expect(checkboxes[1].getAttribute('tabindex')).toBe('-1');

        // Clicking a row checkbox does not double-toggle when useClickableRows is true
        checkboxes[3].click();
        await fixture.whenStable();
        expect(fixture.componentInstance.selected()?.length).toBe(3);

        // Disabled mode restores table role and removes focusability
        fixture.componentInstance.mode.set('disabled');
        await fixture.whenStable();
        expect(table.getAttribute('role')).toBe('table');
        expect(table.hasAttribute('aria-multiselectable')).toBe(false);
        expect(rows[0].hasAttribute('tabindex')).toBe(false);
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

    it('supports programmatic selectAll input and nonFocusable outside of a table', async () => {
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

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
import { PuiSelectableDirective, PuiSelectionDirective } from './selection.directive';
import {
    PuiTableSelectableDirective,
    PuiTableSelectionCheckboxComponent,
    PuiTableSelectionDirective,
} from './table-selection.directive';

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

    it('supports two-way binding of the selected item in single selection mode', async () => {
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
                            <td puiTableCell>{{ item.name }}</td>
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

        const rows: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('tbody tr'));
        expect(rows[1].classList).toContain('bg-dark-highlight');
        expect(rows[1].getAttribute('data-state')).toBe('selected');
        expect(rows[0].classList).not.toContain('bg-dark-highlight');
        expect(rows[0].classList).toContain('cursor-pointer');
        expect(rows[0].querySelector('td')!.getAttribute('role')).toBe('gridcell');

        rows[0].click();
        await fixture.whenStable();

        expect(fixture.componentInstance.selected()).toBe(ITEMS[0]);
        expect(rows[0].classList).toContain('bg-dark-highlight');
        expect(rows[1].classList).not.toContain('bg-dark-highlight');

        // Clicking the selected row again deselects it
        rows[0].click();
        await fixture.whenStable();
        expect(fixture.componentInstance.selected()).toBeNull();
        expect(rows[0].classList).not.toContain('bg-dark-highlight');

        // Selection from the parent is reflected
        fixture.componentInstance.selected.set(ITEMS[2]);
        await fixture.whenStable();
        expect(rows[2].classList).toContain('bg-dark-highlight');
    });

    it('supports two-way binding of selected items in multi selection mode with explicit composable checkboxes', async () => {
        @Component({
            imports: IMPORTS,
            template: `<table
                puiTable
                [puiTableViewSource]="viewSource"
                [selectionMode]="mode()"
                [(selectedItems)]="selected"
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
            readonly mode = signal<'single' | 'multi'>('multi');
            readonly selected = signal<Item[] | null | undefined>([ITEMS[0]]);
        }

        TestBed.configureTestingModule({ providers: [provideTranslateService()] });
        const fixture = TestBed.createComponent(HostComponent);
        await fixture.whenStable();

        const table = fixture.nativeElement.querySelector('table') as HTMLElement;
        expect(table.getAttribute('aria-multiselectable')).toBe('true');

        const checkboxes: HTMLInputElement[] = Array.from(
            fixture.nativeElement.querySelectorAll('pui-table-selection-checkbox input'),
        );
        expect(checkboxes.length).toBe(4);
        expect(checkboxes[0].checked).toBe(false);
        expect(checkboxes[0].indeterminate).toBe(true);
        expect(checkboxes[1].checked).toBe(true);
        expect(checkboxes[2].checked).toBe(false);

        // Rows are not selected by click in multi selection mode
        const rows: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('tbody tr'));
        rows[2].click();
        await fixture.whenStable();
        expect(fixture.componentInstance.selected()).toEqual([ITEMS[0]]);
        expect(rows[2].classList).not.toContain('cursor-pointer');

        checkboxes[2].click();
        await fixture.whenStable();
        expect(fixture.componentInstance.selected()).toEqual([ITEMS[0], ITEMS[1]]);

        checkboxes[1].click();
        await fixture.whenStable();
        expect(fixture.componentInstance.selected()).toEqual([ITEMS[1]]);

        // Select all
        checkboxes[0].click();
        await fixture.whenStable();
        expect(fixture.componentInstance.selected()).toEqual([ITEMS[1], ITEMS[0], ITEMS[2]]);
        expect(checkboxes.map((c) => c.checked)).toEqual([true, true, true, true]);
        expect(checkboxes[0].indeterminate).toBe(false);

        // Deselecting a row unchecks the select all checkbox and sets indeterminate
        checkboxes[3].click();
        await fixture.whenStable();
        expect(checkboxes[0].checked).toBe(false);
        expect(checkboxes[0].indeterminate).toBe(true);

        // Deselect all
        checkboxes[0].click();
        checkboxes[0].click();
        await fixture.whenStable();
        expect(fixture.componentInstance.selected()).toEqual([]);
        expect(checkboxes.map((c) => c.checked)).toEqual([false, false, false, false]);
        expect(checkboxes[0].indeterminate).toBe(false);

        // Selection from the parent is reflected
        fixture.componentInstance.selected.set([ITEMS[2]]);
        await fixture.whenStable();
        expect(checkboxes.map((c) => c.checked)).toEqual([false, false, false, true]);

        // Switching to single mode removes the checkbox column
        fixture.componentInstance.mode.set('single');
        await fixture.whenStable();
        expect(fixture.nativeElement.querySelectorAll('pui-table-selection-checkbox').length).toBe(0);
    });

    it('supports selection outside of a table', async () => {
        @Component({
            imports: [PuiSelectionDirective, PuiSelectableDirective],
            template: `<ul
                puiSelection
                selectionMode="multi"
                [(selectedItems)]="selected"
                (selectAll)="selectAll = $event"
            >
                @for (item of items; track item.id) {
                    <li puiSelectable [selectable]="item">{{ item.name }}</li>
                }
            </ul>`,
        })
        class HostComponent {
            readonly items = ITEMS;
            readonly selected = signal<Item[] | null | undefined>([]);
            selectAll: boolean | undefined;
        }

        const fixture = TestBed.createComponent(HostComponent);
        await fixture.whenStable();

        const selection = fixture.debugElement.children[0].injector.get(PuiSelectionDirective);
        selection.toggle(ITEMS[1]);
        expect(fixture.componentInstance.selected()).toEqual([ITEMS[1]]);
        selection.toggle(ITEMS[1]);
        expect(fixture.componentInstance.selected()).toEqual([]);

        selection.toggleAll(true);
        expect(fixture.componentInstance.selected()).toEqual(ITEMS);
        expect(selection.allSelected()).toBe(true);
        expect(fixture.componentInstance.selectAll).toBe(true);
    });
});

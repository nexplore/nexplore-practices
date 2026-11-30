import { describe, expect, it } from '@jest/globals';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { setupZoneTestEnv } from 'jest-preset-angular/setup-env/zone';
import { of } from 'rxjs';
import { PuiTableCellComponent } from '../table/cell/table-cell.component';
import { PuiTableColumnComponent } from '../table/column/table-column.component';
import { PuiTableRowComponent } from '../table/row/table-row.component';
import { TableViewSource } from '../table/table-view-source';
import { PuiTableComponent } from '../table/table.component';
import { PuiSelectableDirective, PuiSelectionDirective } from './selection.directive';
import { PuiTableSelectableDirective, PuiTableSelectionDirective } from './table-selection.directive';

setupZoneTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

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
    PuiTableComponent,
    PuiTableColumnComponent,
    PuiTableRowComponent,
    PuiTableCellComponent,
    PuiSelectionDirective,
    PuiSelectableDirective,
    PuiTableSelectionDirective,
    PuiTableSelectableDirective,
];

function createViewSource() {
    return new TableViewSource<Item>({ columns: ['id', 'name'] }, () => of({ data: ITEMS, total: ITEMS.length }));
}

const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 10));

describe('PuiSelectionDirective', () => {
    it('supports two-way binding of the selected item in single selection mode', async () => {
        @Component({
            standalone: true,
            imports: IMPORTS,
            template: `<pui-table [tableViewSource]="viewSource" [selectionMode]="'single'" [(selectedItem)]="selected">
                <pui-table-column fieldName="id"></pui-table-column>
                @for (item of items; track item.id) {
                    <pui-table-row [selectable]="item">
                        <pui-table-cell>{{ item.name }}</pui-table-cell>
                    </pui-table-row>
                }
            </pui-table>`,
        })
        class HostComponent {
            readonly viewSource = createViewSource();
            readonly items = ITEMS;
            selected: Item | null | undefined = ITEMS[1];
        }

        TestBed.configureTestingModule({ providers: [provideTranslateService()] });
        const fixture = TestBed.createComponent(HostComponent);
        fixture.detectChanges();
        await flush();
        fixture.detectChanges();

        const rows: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('pui-table-row'));
        expect(rows[1].classList).toContain('bg-dark-highlight');
        expect(rows[0].classList).not.toContain('bg-dark-highlight');

        rows[0].click();
        fixture.detectChanges();

        expect(fixture.componentInstance.selected).toBe(ITEMS[0]);
        expect(rows[0].classList).toContain('bg-dark-highlight');
        expect(rows[1].classList).not.toContain('bg-dark-highlight');

        // Clicking the selected row again deselects it
        rows[0].click();
        fixture.detectChanges();
        expect(fixture.componentInstance.selected).toBeNull();
        expect(rows[0].classList).not.toContain('bg-dark-highlight');

        // Selection from the parent is reflected
        fixture.componentInstance.selected = ITEMS[2];
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
        expect(rows[2].classList).toContain('bg-dark-highlight');
    });

    it('supports two-way binding of the selected items in multi selection mode, with select all', async () => {
        @Component({
            standalone: true,
            imports: IMPORTS,
            template: `<pui-table [tableViewSource]="viewSource" [selectionMode]="mode()" [(selectedItems)]="selected">
                <pui-table-column fieldName="id"></pui-table-column>
                @for (item of items; track item.id) {
                    <pui-table-row [selectable]="item">
                        <pui-table-cell>{{ item.name }}</pui-table-cell>
                    </pui-table-row>
                }
            </pui-table>`,
        })
        class HostComponent {
            readonly viewSource = createViewSource();
            readonly items = ITEMS;
            readonly mode = signal<'single' | 'multi'>('multi');
            selected: Item[] | null | undefined = [ITEMS[0]];
        }

        TestBed.configureTestingModule({ providers: [provideTranslateService()] });
        const fixture = TestBed.createComponent(HostComponent);
        fixture.detectChanges();
        await flush();
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        const checkboxes: HTMLInputElement[] = Array.from(
            fixture.nativeElement.querySelectorAll('pui-table-selection-checkbox input'),
        );
        // One in the header + one per row
        expect(checkboxes.length).toBe(4);
        expect(checkboxes[1].checked).toBe(true);
        expect(checkboxes[2].checked).toBe(false);

        checkboxes[2].click();
        fixture.detectChanges();
        expect(fixture.componentInstance.selected).toEqual([ITEMS[0], ITEMS[1]]);

        checkboxes[1].click();
        fixture.detectChanges();
        expect(fixture.componentInstance.selected).toEqual([ITEMS[1]]);

        // Select all
        checkboxes[0].click();
        fixture.detectChanges();
        expect(fixture.componentInstance.selected).toEqual([ITEMS[1], ITEMS[0], ITEMS[2]]);

        // Switching to single mode removes the checkbox column
        fixture.componentInstance.mode.set('single');
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelectorAll('pui-table-selection-checkbox').length).toBe(0);
    });
});

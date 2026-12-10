import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { Component, signal, Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OrderDirection } from '@nexplore/practices-ui';
import { provideTranslateService } from '@ngx-translate/core';
import { NEVER, Observable, of } from 'rxjs';
import { PuiSelectAllIndeterminateEvent, PuiSelectionMode } from '../../selection/types';
import {
    PuiTableCellDefDirective,
    PuiTableColumnDefDirective,
    PuiTableFooterCellDefDirective,
    PuiTableHeaderCellDefDirective,
} from '../column-def/table-column-def.directive';
import { PuiTablePaginationComponent } from '../pagination/table-pagination.component';
import { PuiTableRowActionDirective } from '../row-action/table-row-action.directive';
import { TableViewSource } from '../table-view-source';
import {
    PuiDataTableCaptionDefDirective,
    PuiDataTableEmptyDefDirective,
    PuiDataTableFooterDirective,
    PuiDataTableLoadingDefDirective,
    PuiDataTablePaginationDirective,
    PuiDataTableRowActionsDefDirective,
    PuiDataTableSelectionCellDefDirective,
    PuiDataTableSelectionHeaderDefDirective,
    PuiDataTableStatusDefDirective,
    PuiDataTableToolbarDirective,
} from './data-table-slots.directive';
import { PuiDataTableComponent } from './data-table.component';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

interface Item {
    id: number;
    name: string;
    role: string;
}

const ITEMS: Item[] = [
    { id: 1, name: 'Alice', role: 'Admin' },
    { id: 2, name: 'Bob', role: 'Editor' },
    { id: 3, name: 'Charlie', role: 'Viewer' },
];

const DATA_TABLE_IMPORTS = [
    PuiDataTableComponent,
    PuiTableColumnDefDirective,
    PuiTableHeaderCellDefDirective,
    PuiTableCellDefDirective,
    PuiTableFooterCellDefDirective,
    PuiDataTableToolbarDirective,
    PuiDataTablePaginationDirective,
    PuiDataTableFooterDirective,
    PuiDataTableCaptionDefDirective,
    PuiDataTableEmptyDefDirective,
    PuiDataTableLoadingDefDirective,
    PuiDataTableStatusDefDirective,
    PuiDataTableRowActionsDefDirective,
    PuiDataTableSelectionHeaderDefDirective,
    PuiDataTableSelectionCellDefDirective,
    PuiTablePaginationComponent,
    PuiTableRowActionDirective,
];

function createFixture<T>(component: Type<T>) {
    TestBed.configureTestingModule({ providers: [provideTranslateService()] });
    return TestBed.createComponent(component);
}

async function settle(fixture: ComponentFixture<unknown>) {
    for (let i = 0; i < 2; i++) {
        await fixture.whenStable();
        await new Promise<void>((resolve) => setTimeout(resolve, 350));
    }
    await fixture.whenStable();
}

const query = <T extends Element = HTMLElement>(fixture: ComponentFixture<unknown>, selector: string) =>
    fixture.nativeElement.querySelector(selector) as T;
const queryAll = <T extends Element = HTMLElement>(fixture: ComponentFixture<unknown>, selector: string) =>
    Array.from(fixture.nativeElement.querySelectorAll(selector)) as T[];

describe('PuiDataTableComponent', () => {
    afterEach(() => {
        TestBed.resetTestingModule();
    });

    it('renders sensible defaults with minimal column defs, caption, empty state, and table a11y roles', async () => {
        @Component({
            imports: DATA_TABLE_IMPORTS,
            template: `<pui-data-table [data]="rows()" caption="Team members" [noItemsMessage]="emptyMsg()">
                <ng-container puiTableColumnDef="id" label="ID" align="right" />
                <ng-container puiTableColumnDef="name" label="Name" />
                <ng-container puiTableColumnDef="role" />
            </pui-data-table>`,
        })
        class HostComponent {
            readonly rows = signal<Item[]>(ITEMS);
            readonly emptyMsg = signal<string | undefined>(undefined);
        }

        const fixture = createFixture(HostComponent);
        await fixture.whenStable();

        const table = query(fixture, 'table[puiTable]');
        expect(table.getAttribute('role')).toBe('table');
        expect(table.getAttribute('data-layout')).toBe('table');
        expect(query(fixture, 'caption').textContent?.trim()).toBe('Team members');

        const headers = queryAll(fixture, 'th[puiTableHead]');
        expect(headers.map((h) => h.textContent?.trim())).toEqual(['ID', 'Name', 'role']);
        expect(headers[0].getAttribute('role')).toBe('columnheader');
        expect(headers[0].getAttribute('data-align')).toBe('right');

        const bodyRows = queryAll(fixture, 'tbody tr[puiTableRow]');
        expect(bodyRows.length).toBe(3);
        expect(bodyRows[0].getAttribute('role')).toBe('row');
        expect(bodyRows[0].hasAttribute('aria-selected')).toBe(false);
        expect(bodyRows[0].querySelector('td')?.getAttribute('role')).toBe('cell');
        expect(queryAll(fixture, 'tbody tr:first-child td').map((c) => c.textContent?.trim())).toEqual([
            '1',
            'Alice',
            'Admin',
        ]);

        // Empty state default
        fixture.componentInstance.rows.set([]);
        await fixture.whenStable();
        expect(query(fixture, 'pui-table-empty').textContent).toContain('Practices.Labels_Table_NoEntries');

        fixture.componentInstance.emptyMsg.set('No members');
        await fixture.whenStable();
        expect(query(fixture, 'pui-table-empty').textContent).toContain('No members');
    });

    it('replaces every default slot when custom slots or content children are provided', async () => {
        @Component({
            imports: DATA_TABLE_IMPORTS,
            template: `<pui-data-table
                [tableViewSource]="viewSource()"
                selectable="multi"
                [(selectedItems)]="selected"
                [paginate]="true"
                [rowActionTrigger]="true"
                actionsLabel="Ops"
            >
                <div puiDataTableToolbar class="custom-toolbar">Toolbar Controls</div>

                <ng-template puiDataTableCaption>Custom Caption</ng-template>

                <ng-template puiDataTableSelectionHeader let-sel>
                    <button type="button" class="custom-select-all" (click)="sel?.toggleAll(true)">All</button>
                </ng-template>
                <ng-template puiDataTableSelectionCell let-item>
                    <span class="custom-sel-cell">pick-{{ item.id }}</span>
                </ng-template>

                <ng-container puiTableColumnDef="name">
                    <ng-template puiTableHeaderCellDef>Full Name</ng-template>
                    <ng-template puiTableCellDef let-item>
                        <button puiTableRowAction type="button" (click)="opened.push(item.id)">{{ item.name }}</button>
                    </ng-template>
                    <ng-template puiTableFooterCellDef>Footer Total</ng-template>
                </ng-container>

                <ng-template puiDataTableRowActions let-item>
                    <button type="button" class="custom-action">Edit {{ item.id }}</button>
                </ng-template>

                <ng-template puiDataTableLoading>
                    <span class="custom-loading">Fetching...</span>
                </ng-template>

                <ng-template puiDataTableEmpty>
                    <span class="custom-empty">Zero records</span>
                </ng-template>

                <ng-template puiDataTableStatus let-vs>
                    <span class="custom-status">Status count: {{ vs.itemsCount() ?? 0 }}</span>
                </ng-template>

                <div puiDataTablePagination class="custom-pager">Custom Pager</div>
                <div puiDataTableFooter class="custom-footer">Custom Footer</div>
            </pui-data-table>`,
        })
        class HostComponent {
            readonly busySource = new TableViewSource<Item>(
                { columns: ['id', 'name', 'role'] },
                () => NEVER as Observable<{ data: Item[]; total: number }>,
            );
            readonly dataSource = new TableViewSource<Item>({ columns: ['id', 'name', 'role'] }, () =>
                of({ data: ITEMS, total: ITEMS.length }),
            );
            readonly emptySource = new TableViewSource<Item>({ columns: ['id', 'name', 'role'] }, () =>
                of({ data: [], total: 0 }),
            );
            readonly viewSource = signal<TableViewSource<Item>>(this.busySource);
            readonly selected = signal<Item[] | null | undefined>([]);
            readonly opened: number[] = [];
        }

        const fixture = createFixture(HostComponent);
        await settle(fixture);

        // Custom toolbar, caption, loading, status, pagination (replaces default pui-table-pagination), footer
        expect(query(fixture, '.custom-toolbar').textContent?.trim()).toBe('Toolbar Controls');
        expect(query(fixture, 'caption').textContent?.trim()).toBe('Custom Caption');
        expect(query(fixture, '.custom-loading').textContent?.trim()).toBe('Fetching...');
        expect(query(fixture, 'pui-table-loading')).toBeNull();
        expect(query(fixture, '.custom-pager').textContent?.trim()).toBe('Custom Pager');
        expect(query(fixture, 'pui-table-pagination')).toBeNull();
        expect(query(fixture, '.custom-footer').textContent?.trim()).toBe('Custom Footer');
        expect(query(fixture, '.custom-status')).not.toBeNull();
        expect(query(fixture, 'pui-table-status')).toBeNull();
        expect(query(fixture, '.custom-select-all')).not.toBeNull();

        // Switch to populated viewSource
        fixture.componentInstance.viewSource.set(fixture.componentInstance.dataSource);
        await settle(fixture);

        expect(queryAll(fixture, '.custom-sel-cell').length).toBe(3);
        expect(queryAll(fixture, '.custom-action').length).toBe(3);
        expect(query(fixture, 'tfoot').textContent).toContain('Footer Total');
        expect(query(fixture, '.custom-status').textContent).toContain('Status count: 3');

        // Row action trigger works on row click
        query(fixture, 'tbody tr:first-child').click();
        expect(fixture.componentInstance.opened).toEqual([1]);

        // Custom select-all header button drives selection
        query<HTMLButtonElement>(fixture, '.custom-select-all').click();
        await fixture.whenStable();
        expect(fixture.componentInstance.selected()?.length).toBe(3);

        // Switch to empty viewSource -> custom empty template
        fixture.componentInstance.viewSource.set(fixture.componentInstance.emptySource);
        await settle(fixture);
        expect(query(fixture, '.custom-empty').textContent?.trim()).toBe('Zero records');
        expect(query(fixture, 'pui-table-empty')).toBeNull();
    });

    it('renders layout="grid" with CssGridSize tracks, colspan, full span, sticky header/footer, and roles', async () => {
        @Component({
            imports: DATA_TABLE_IMPORTS,
            template: `<pui-data-table
                [data]="rows()"
                layout="grid"
                [stickyHeader]="true"
                [stickyFooter]="true"
                selectable="multi"
                [paginate]="true"
                actionsLabel="Actions"
                actionsSize="6rem"
            >
                <ng-container puiTableColumnDef="id" label="ID" size="64px" />
                <ng-container puiTableColumnDef="name" label="Name" size="1fr" [colspan]="colspan()" />
                <ng-container puiTableColumnDef="role" label="Role" size="minmax(8rem, auto)" />
                <ng-template puiDataTableRowActions let-item>
                    <span>#{{ item.id }}</span>
                </ng-template>
            </pui-data-table>`,
        })
        class HostComponent {
            readonly rows = signal<Item[]>(ITEMS);
            readonly colspan = signal<number | string | undefined>(undefined);
        }

        const fixture = createFixture(HostComponent);
        await fixture.whenStable();

        const table = query(fixture, 'table[puiTable]');
        expect(table.getAttribute('data-layout')).toBe('grid');
        expect(table.getAttribute('role')).toBe('grid');
        expect(table.getAttribute('aria-multiselectable')).toBe('true');
        expect(table.style.getPropertyValue('--pui-table-cols-template')).toBe('auto 64px 1fr minmax(8rem, auto) 6rem');

        const thead = query(fixture, 'thead[puiTableHeader]');
        const tfoot = query(fixture, 'tfoot[puiTableFooter]');
        expect(thead.getAttribute('data-sticky')).toBe('true');
        expect(tfoot.getAttribute('data-sticky')).toBe('true');
        // Sticky grid mode renders default pagination inside tfoot with full-width colspan
        expect(tfoot.querySelector('pui-table-pagination')).not.toBeNull();
        expect(tfoot.querySelector('td[data-colspan="full"]')).not.toBeNull();

        // Grid cells have role="gridcell" and layout="grid" delegates row border to the row subgrid
        const firstRow = query(fixture, 'tbody tr[puiTableRow]');
        const cells = Array.from(firstRow.querySelectorAll('td[puiTableCell]')) as HTMLElement[];
        expect(firstRow.getAttribute('data-layout')).toBe('grid');
        expect(firstRow.getAttribute('data-border-bottom')).toBe('true');
        expect(cells[1].getAttribute('role')).toBe('gridcell');
        expect(cells[1].getAttribute('data-layout')).toBe('grid');

        // Numeric colspan on column def mirrors to --pui-colspan
        fixture.componentInstance.colspan.set(2);
        await fixture.whenStable();
        expect(cells[2].style.getPropertyValue('--pui-colspan')).toBe('2');

        // Empty row uses colspan="full" in grid mode
        fixture.componentInstance.rows.set([]);
        await fixture.whenStable();
        expect(query(fixture, 'tbody td[data-colspan="full"]')).not.toBeNull();
    });

    it('supports TableViewSource sorting and standalone sorting with aria-sort', async () => {
        @Component({
            imports: DATA_TABLE_IMPORTS,
            template: `<pui-data-table
                [data]="rows"
                [sortable]="true"
                [(sortColumn)]="sortCol"
                [(sortDirection)]="sortDir"
            >
                <ng-container puiTableColumnDef="id" label="ID" />
                <ng-container puiTableColumnDef="name" label="Name" />
                <ng-container puiTableColumnDef="role" label="Role" [sortable]="false" />
            </pui-data-table>`,
        })
        class StandaloneSortHost {
            readonly rows = ITEMS;
            readonly sortCol = signal<string | null>(null);
            readonly sortDir = signal<OrderDirection | null>(null);
        }

        const fixture = createFixture(StandaloneSortHost);
        await fixture.whenStable();

        const headers = queryAll(fixture, 'th[puiTableHead]');
        expect(headers[0].querySelector('pui-table-sort')).not.toBeNull();
        expect(headers[1].querySelector('pui-table-sort')).not.toBeNull();
        expect(headers[2].querySelector('pui-table-sort')).toBeNull();

        // Sort by ID -> descending, then ascending
        headers[0].querySelector('button')!.click();
        await fixture.whenStable();
        expect(fixture.componentInstance.sortCol()).toBe('id');
        expect(fixture.componentInstance.sortDir()).toBe(OrderDirection.Desc);
        expect(headers[0].getAttribute('aria-sort')).toBe('descending');
        expect(headers[1].hasAttribute('aria-sort')).toBe(false);

        headers[0].querySelector('button')!.click();
        await fixture.whenStable();
        expect(fixture.componentInstance.sortDir()).toBe(OrderDirection.Asc);
        expect(headers[0].getAttribute('aria-sort')).toBe('ascending');

        // Sort by Name -> clears aria-sort on ID
        headers[1].querySelector('button')!.click();
        await fixture.whenStable();
        expect(fixture.componentInstance.sortCol()).toBe('name');
        expect(headers[1].getAttribute('aria-sort')).toBe('descending');
        expect(headers[0].hasAttribute('aria-sort')).toBe(false);

        TestBed.resetTestingModule();

        // Connected TableViewSource sorting
        const loadFn = jest.fn(() => of({ data: ITEMS, total: ITEMS.length }));
        @Component({
            imports: DATA_TABLE_IMPORTS,
            template: `<pui-data-table [tableViewSource]="viewSource">
                <ng-container puiTableColumnDef="id" [field]="viewSource.columns.id" />
                <ng-container puiTableColumnDef="name" [field]="viewSource.columns.name" [sortable]="true" />
            </pui-data-table>`,
        })
        class ViewSourceSortHost {
            readonly viewSource = new TableViewSource<Item>({ columns: ['id', 'name'] }, () => loadFn());
        }

        const vsFixture = createFixture(ViewSourceSortHost);
        await settle(vsFixture);

        const vsHeaders = queryAll(vsFixture, 'th[puiTableHead]');
        vsHeaders[1].querySelector('button')!.click();
        await settle(vsFixture);
        expect(vsFixture.componentInstance.viewSource.columns.name?.sortDir).toBe(OrderDirection.Desc);
        expect(vsHeaders[1].getAttribute('aria-sort')).toBe('descending');
    });

    it('supports single/multi selection, keyboard Enter/Space, selectAllChange, and selectAllIndeterminate', async () => {
        @Component({
            imports: DATA_TABLE_IMPORTS,
            template: `<pui-data-table
                [data]="rows"
                [selectable]="mode()"
                selectionComparisonKey="id"
                [(selectedItem)]="selectedItem"
                [(selectedItems)]="selectedItems"
                (selectAllChange)="selectAllChanges.push($event)"
                (selectAllIndeterminate)="indeterminateEvents.push($event)"
            >
                <ng-container puiTableColumnDef="id" label="ID" />
                <ng-container puiTableColumnDef="name" label="Name" />
            </pui-data-table>`,
        })
        class HostComponent {
            readonly rows = ITEMS;
            readonly mode = signal<PuiSelectionMode>('single');
            readonly selectedItem = signal<Item | null | undefined>(null);
            readonly selectedItems = signal<Item[] | null | undefined>([]);
            readonly selectAllChanges: boolean[] = [];
            readonly indeterminateEvents: PuiSelectAllIndeterminateEvent<Item>[] = [];
        }

        const fixture = createFixture(HostComponent);
        await fixture.whenStable();

        const table = query(fixture, 'table[puiTable]');
        expect(table.getAttribute('role')).toBe('grid');

        const bodyRows = () => queryAll(fixture, 'tbody tr[puiTableRow]');
        expect(bodyRows()[0].getAttribute('tabindex')).toBe('0');
        expect(bodyRows()[0].getAttribute('aria-selected')).toBe('false');

        // Enter selects row in single mode
        const enter = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });
        bodyRows()[0].dispatchEvent(enter);
        await fixture.whenStable();
        expect(fixture.componentInstance.selectedItem()).toEqual(ITEMS[0]);
        expect(bodyRows()[0].getAttribute('aria-selected')).toBe('true');

        // Switch to multi mode -> checkboxes appear, select-all & indeterminate work
        fixture.componentInstance.mode.set('multi');
        await fixture.whenStable();
        expect(table.getAttribute('aria-multiselectable')).toBe('true');

        const checkboxes = () => queryAll<HTMLInputElement>(fixture, 'pui-table-selection-checkbox input');
        expect(checkboxes().length).toBe(4);

        checkboxes()[0].click();
        await fixture.whenStable();
        expect(fixture.componentInstance.selectAllChanges).toEqual([true]);
        expect(fixture.componentInstance.selectedItems()?.length).toBe(3);

        checkboxes()[2].click();
        await fixture.whenStable();
        expect(fixture.componentInstance.indeterminateEvents).toEqual([{ allSelectedExcept: [ITEMS[1]] }]);
        expect(checkboxes()[0].indeterminate).toBe(true);
    });
});

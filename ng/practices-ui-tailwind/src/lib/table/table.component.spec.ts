import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { AsyncPipe } from '@angular/common';
import { Component, signal, Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OrderDirection } from '@nexplore/practices-ui';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { firstValueFrom, NEVER, Observable, of } from 'rxjs';
import { PuiTableCellComponent } from './cell/table-cell.component';
import { PuiTableColActionsComponent } from './col-actions/table-col-actions.component';
import { PuiTableColumnTranslateDirective } from './column/table-column-translate.directive';
import { PuiTableColumnComponent } from './column/table-column.component';
import { PuiTableFooterComponent } from './footer/table-footer.component';
import { PuiTablePaginationInfiniteScrollComponent } from './infinite-scroll/table-pagination-infinite-scroll.component';
import { PuiTablePageSizeComponent } from './pagination/table-page-size.component';
import { PuiTablePaginationComponent } from './pagination/table-pagination.component';
import { PuiTableRowActionTriggerDirective } from './row-action/table-row-action-trigger.directive';
import { PuiTableRowActionDirective } from './row-action/table-row-action.directive';
import { PuiTableRowComponent } from './row/table-row.component';
import { TableViewSource } from './table-view-source';
import { PuiTableComponent } from './table.component';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

interface Item {
    id: number;
    name: string;
}

const ITEMS: Item[] = Array.from({ length: 45 }, (_, i) => ({ id: i + 1, name: `Item ${i + 1}` }));

const IMPORTS = [
    AsyncPipe,
    PuiTableComponent,
    PuiTableColumnComponent,
    PuiTableColumnTranslateDirective,
    PuiTableRowComponent,
    PuiTableCellComponent,
    PuiTableFooterComponent,
    PuiTablePaginationComponent,
    PuiTablePageSizeComponent,
    PuiTablePaginationInfiniteScrollComponent,
    PuiTableRowActionTriggerDirective,
    PuiTableRowActionDirective,
    PuiTableColActionsComponent,
];

function loadItems(items: Item[]) {
    return jest.fn((params: { skip?: number; take?: number }) => {
        const skip = params.skip ?? 0;
        const take = params.take ?? items.length;
        return of({ data: items.slice(skip, skip + take), total: items.length });
    });
}

/** Waits for the debounced loading of the view source and the change detection */
async function settle(fixture: ComponentFixture<unknown>) {
    for (let i = 0; i < 2; i++) {
        await fixture.whenStable();
        await new Promise<void>((resolve) => setTimeout(resolve, 350));
    }
    await fixture.whenStable();
}

function createFixture<T>(component: Type<T>) {
    TestBed.configureTestingModule({ providers: [provideTranslateService()] });
    return TestBed.createComponent(component);
}

const query = <T extends Element = HTMLElement>(fixture: ComponentFixture<unknown>, selector: string) =>
    fixture.nativeElement.querySelector(selector) as T;
const queryAll = <T extends Element = HTMLElement>(fixture: ComponentFixture<unknown>, selector: string) =>
    Array.from(fixture.nativeElement.querySelectorAll(selector)) as T[];

describe('PuiTableComponent', () => {
    afterEach(() => {
        TestBed.resetTestingModule();
    });

    it('renders columns, applies column inputs to the view source, pages and sorts the view source', async () => {
        @Component({
            imports: IMPORTS,
            template: `<pui-table [tableViewSource]="viewSource">
                <pui-table-column fieldName="id" [sortable]="true" columnLabel="Identifier"></pui-table-column>
                <pui-table-column [field]="viewSource.columns.name"></pui-table-column>
                @for (item of viewSource.pageData$ | async; track item.id) {
                    <pui-table-row>
                        <pui-table-cell>{{ item.name }}</pui-table-cell>
                    </pui-table-row>
                }
                <pui-table-footer>
                    <pui-table-pagination [pageSize]="10" (currentPageChange)="pageChanges.push($event)">
                        <pui-table-page-size [pageSizeOptions]="[10, 20]">Page size</pui-table-page-size>
                    </pui-table-pagination>
                </pui-table-footer>
            </pui-table>`,
        })
        class HostComponent {
            readonly loadFn = loadItems(ITEMS);
            readonly viewSource = new TableViewSource<Item>({ columns: ['id', 'name'] }, (params) =>
                this.loadFn(params),
            );
            readonly pageChanges: number[] = [];
        }

        const fixture = createFixture(HostComponent);
        await settle(fixture);

        const { viewSource, loadFn, pageChanges } = fixture.componentInstance;
        expect(viewSource.columns.id?.sortable).toBe(true);
        expect(viewSource.columns.id?.columnLabel).toBe('Identifier');
        expect(viewSource.columns.name?.sortable).toBeUndefined();

        const columnHeaders = queryAll(fixture, 'pui-table-column');
        expect(columnHeaders[0].textContent).toContain('Identifier');
        expect(columnHeaders[1].textContent).toContain('name');
        expect(columnHeaders[0].getAttribute('role')).toBe('columnheader');
        expect(query(fixture, 'pui-table').getAttribute('role')).toBe('table');

        // Pagination: page size input is applied, 10 rows rendered
        expect(queryAll(fixture, 'pui-table-row').length).toBe(10);
        expect(loadFn.mock.calls.at(-1)?.[0]).toEqual(expect.objectContaining({ skip: 0, take: 10 }));
        expect(query(fixture, 'pui-table-pagination').textContent).toContain('5');

        // Next page
        query<HTMLButtonElement>(fixture, '.pagination-next').click();
        await settle(fixture);
        expect(loadFn.mock.calls.at(-1)?.[0].skip).toBe(10);
        expect(query<HTMLInputElement>(fixture, '.pagination-current').value).toBe('2');
        expect(pageChanges).toEqual([2]);

        // Current page input, corrected to the last page
        const currentPageInput = query<HTMLInputElement>(fixture, '.pagination-current');
        currentPageInput.value = '99';
        currentPageInput.dispatchEvent(new Event('blur'));
        await settle(fixture);
        expect(loadFn.mock.calls.at(-1)?.[0].skip).toBe(40);
        expect(currentPageInput.value).toBe('5');

        // Page size, keeps the first item of the current page displayed
        const pageSizeSelect = query<HTMLSelectElement>(fixture, 'pui-table-page-size select');
        expect(query<HTMLLabelElement>(fixture, 'pui-table-page-size label').htmlFor).toBe(pageSizeSelect.id);
        expect(pageSizeSelect.value).toBe('10');
        pageSizeSelect.value = '20';
        pageSizeSelect.dispatchEvent(new Event('change'));
        await settle(fixture);
        // Item 41 (first of page 5 with 10 per page) stays displayed: page 3 with 20 per page, items 41-45
        expect(loadFn.mock.calls.at(-1)?.[0]).toEqual(expect.objectContaining({ skip: 40, take: 20 }));
        expect(queryAll(fixture, 'pui-table-row').length).toBe(5);

        // Sorting
        columnHeaders[0].querySelector('button')!.click();
        await settle(fixture);
        expect(viewSource.columns.id?.sortDir).toBe(OrderDirection.Desc);
        expect(columnHeaders[0].getAttribute('aria-sort')).toBe('descending');

        columnHeaders[0].querySelector('button')!.click();
        await settle(fixture);
        expect(viewSource.columns.id?.sortDir).toBe(OrderDirection.Asc);
        expect(columnHeaders[0].getAttribute('aria-sort')).toBe('ascending');
        expect(columnHeaders[1].hasAttribute('aria-sort')).toBe(false);
        expect(columnHeaders[1].querySelector('button')!.disabled).toBe(true);
    });

    it('shows the busy state and the no items message', async () => {
        @Component({
            imports: IMPORTS,
            template: `<pui-table [tableViewSource]="viewSource()" [noItemsMessage]="noItemsMessage()">
                <pui-table-column fieldName="id"></pui-table-column>
            </pui-table>`,
        })
        class HostComponent {
            readonly busySource = new TableViewSource<Item>(
                { columns: ['id'] },
                () => NEVER as Observable<{ data: Item[]; total: number }>,
            );
            readonly emptySource = new TableViewSource<Item>({ columns: ['id'] }, loadItems([]));
            readonly viewSource = signal(this.busySource);
            readonly noItemsMessage = signal<string | undefined>(undefined);
        }

        const fixture = createFixture(HostComponent);
        await settle(fixture);

        const table = query(fixture, 'pui-table');
        expect(table.classList).toContain('animate-pulse');
        expect(table.querySelector('pui-icon-spinner')).not.toBeNull();

        fixture.componentInstance.viewSource.set(fixture.componentInstance.emptySource);
        await settle(fixture);
        expect(table.classList).not.toContain('animate-pulse');
        expect(table.querySelector('pui-icon-spinner')).toBeNull();
        expect(table.querySelector('tbody')!.textContent).toContain('Practices.Labels_Table_NoEntries');

        fixture.componentInstance.noItemsMessage.set('Nothing here');
        await settle(fixture);
        expect(table.querySelector('tbody')!.textContent).toContain('Nothing here');

        fixture.componentInstance.noItemsMessage.set('');
        await settle(fixture);
        expect(table.querySelector('tbody')!.textContent!.trim()).toBe('');
    });

    it('announces user interactions', async () => {
        @Component({
            imports: IMPORTS,
            template: `<pui-table><pui-table-column>H1</pui-table-column></pui-table>`,
        })
        class HostComponent {}

        const fixture = createFixture(HostComponent);
        await fixture.whenStable();
        const table = fixture.debugElement.children[0].componentInstance as PuiTableComponent;

        expect(table.interactionNotification()).toBeNull();
        table.triggerInteractionEvent({ type: 'page', number: 2 });
        expect(table.interactionNotification()).toEqual({
            type: 'page',
            number: 2,
            key: 'Practices.Labels_Table_Notification_Page',
        });
    });

    it('renders template columns without a view source and translates column labels', async () => {
        @Component({
            imports: IMPORTS,
            template: `<pui-table>
                <pui-table-column fieldName="a" columnLabel="Label A" align="right"></pui-table-column>
                <pui-table-column translate>Labels.ByContent</pui-table-column>
                <pui-table-column translate="Labels.ByAttr" [translateParams]="{ count: count() }"></pui-table-column>
                <pui-table-column [noPadding]="true">Plain</pui-table-column>
            </pui-table>`,
        })
        class HostComponent {
            readonly count = signal(1);
        }

        const fixture = createFixture(HostComponent);
        const translate = TestBed.inject(TranslateService);
        translate.setTranslation('en', { Labels: { ByContent: 'By content', ByAttr: 'By attribute {{count}}' } });
        await firstValueFrom(translate.use('en'));
        await fixture.whenStable();

        const columns = queryAll(fixture, 'pui-table-column');
        expect(columns[0].textContent!.trim()).toBe('Label A');
        expect(columns[0].querySelector('button')!.classList).toContain('flex-row-reverse');
        expect(columns[1].textContent!.trim()).toBe('By content');
        expect(columns[2].textContent!.trim()).toBe('By attribute 1');
        expect(columns[3].textContent!.trim()).toBe('Plain');
        expect(columns[0].classList).toContain('p-3');
        expect(columns[3].classList).not.toContain('p-3');

        fixture.componentInstance.count.set(2);
        await fixture.whenStable();
        expect(columns[2].textContent!.trim()).toBe('By attribute 2');

        translate.setTranslation('de', { Labels: { ByContent: 'Nach Inhalt' } });
        await firstValueFrom(translate.use('de'));
        await fixture.whenStable();
        expect(columns[1].textContent!.trim()).toBe('Nach Inhalt');
    });

    it('applies the cell and row classes', async () => {
        @Component({
            imports: IMPORTS,
            template: `<pui-table>
                <pui-table-row>
                    <pui-table-cell align="center">A</pui-table-cell>
                    <pui-table-cell [noPadding]="true">B</pui-table-cell>
                </pui-table-row>
                <pui-table-row [borderBottom]="false" [borderTop]="true">
                    <pui-table-cell>C</pui-table-cell>
                </pui-table-row>
                <pui-table-footer>
                    <pui-table-row><pui-table-cell>Footer</pui-table-cell></pui-table-row>
                </pui-table-footer>
            </pui-table>`,
        })
        class HostComponent {}

        const fixture = createFixture(HostComponent);
        await fixture.whenStable();

        const rows = queryAll(fixture, 'pui-table-row');
        expect(rows[0].getAttribute('role')).toBe('row');
        expect(rows[0].classList).toContain('table-row');

        const cells = queryAll(fixture, 'pui-table-cell');
        expect(cells[0].getAttribute('role')).toBe('cell');
        expect(cells[0].classList).toContain('text-center');
        expect(cells[0].classList).toContain('p-3');
        expect(cells[0].classList).toContain('border-b');
        expect(cells[0].classList).not.toContain('border-t');
        expect(cells[1].classList).not.toContain('p-3');
        expect(cells[1].classList).toContain('text-left');
        expect(cells[2].classList).not.toContain('border-b');
        expect(cells[2].classList).toContain('border-t');
        expect(cells[3].classList).toContain('font-medium');
        expect(cells[0].classList).not.toContain('font-medium');
        expect(query(fixture, 'pui-table-footer').getAttribute('role')).toBe('rowgroup');
    });

    it('triggers the row action when the row is clicked', async () => {
        @Component({
            imports: IMPORTS,
            template: `<pui-table>
                <pui-table-row puiTableRowActionTrigger [puiTableRowActionTriggerDisabled]="disabled()">
                    <pui-table-cell
                        ><button puiTableRowAction (click)="actions = actions + 1">Open</button></pui-table-cell
                    >
                    <pui-table-cell class="text">Text</pui-table-cell>
                    <pui-table-cell>
                        <pui-table-col-actions [showOptionsMenu]="showOptionsMenu()">
                            <button class="col-action" (click)="colActions = colActions + 1">Delete</button>
                        </pui-table-col-actions>
                    </pui-table-cell>
                </pui-table-row>
            </pui-table>`,
        })
        class HostComponent {
            readonly disabled = signal(false);
            readonly showOptionsMenu = signal(false);
            actions = 0;
            colActions = 0;
        }

        const fixture = createFixture(HostComponent);
        await fixture.whenStable();
        const host = fixture.componentInstance;
        const row = query(fixture, 'pui-table-row');

        expect(row.classList).toContain('cursor-pointer');
        expect(row.classList).toContain('hover:bg-very-light-secondary');

        query(fixture, '.text').click();
        expect(host.actions).toBe(1);

        // Clicking the action itself does not trigger it twice
        query(fixture, '[puiTableRowAction]').click();
        expect(host.actions).toBe(2);

        // Clicking a col action does not trigger the row action
        query(fixture, '.col-action').click();
        expect(host.actions).toBe(2);
        expect(host.colActions).toBe(1);

        host.disabled.set(true);
        await fixture.whenStable();
        expect(row.classList).not.toContain('cursor-pointer');
        query(fixture, '.text').click();
        expect(host.actions).toBe(2);

        // With the options menu, the col actions are rendered hidden as long as the menu is closed
        host.showOptionsMenu.set(true);
        await fixture.whenStable();
        expect(queryAll(fixture, '.col-action').length).toBe(1);
        expect(query(fixture, '.col-action').closest('.hidden')).not.toBeNull();
    });

    it('prefetches the next pages with the infinite scroll', async () => {
        const items = ITEMS.slice(0, 20);

        @Component({
            imports: IMPORTS,
            template: `<pui-table [tableViewSource]="viewSource">
                <pui-table-column fieldName="id"></pui-table-column>
                <pui-table-footer>
                    <pui-table-pagination-infinite-scroll [pageSize]="10" />
                </pui-table-footer>
            </pui-table>`,
        })
        class HostComponent {
            readonly loadFn = loadItems(items);
            readonly viewSource = new TableViewSource<Item>({ columns: ['id'] }, (params) => this.loadFn(params));
        }

        const fixture = createFixture(HostComponent);
        await settle(fixture);

        expect(fixture.componentInstance.loadFn).toHaveBeenCalledWith(
            expect.objectContaining({ skip: 15, take: 10, includeTotal: false }),
        );
        expect(query(fixture, 'pui-table-pagination-infinite-scroll').textContent).toContain(
            'Practices.Labels_Table_NoMoreDataAvailable',
        );
    });
});

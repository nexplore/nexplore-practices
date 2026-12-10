import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { NgTemplateOutlet } from '@angular/common';
import { Component, signal, Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OrderDirection } from '@nexplore/practices-ui';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { firstValueFrom, NEVER, Observable, of } from 'rxjs';
import { PuiTableBodyDirective } from './body/table-body.directive';
import { PuiTableCaptionDirective } from './caption/table-caption.directive';
import { PuiTableHoverEmphasisDirective } from './cell/hover-emphasis.directive';
import { PuiTableCellDirective } from './cell/table-cell.directive';
import { PuiTableColActionsComponent } from './col-actions/table-col-actions.component';
import {
    PuiTableCellDefDirective,
    PuiTableColumnDefDirective,
    PuiTableFooterCellDefDirective,
    PuiTableHeaderCellDefDirective,
} from './column-def/table-column-def.directive';
import { PuiTableColumnLabelComponent } from './column-label/table-column-label.component';
import { PuiTableViewSourceDirective } from './data-source/table-view-source.directive';
import { PuiTableFooterDirective } from './footer/table-footer.directive';
import { PuiTableHeadDirective } from './head/table-head.directive';
import { PuiTableHeaderDirective } from './header/table-header.directive';
import { PuiTablePaginationInfiniteScrollComponent } from './infinite-scroll/table-pagination-infinite-scroll.component';
import { PuiTablePageSizeComponent } from './pagination/table-page-size.component';
import { PuiTablePaginationComponent } from './pagination/table-pagination.component';
import { PuiTableRowActionTriggerDirective } from './row-action/table-row-action-trigger.directive';
import { PuiTableRowActionDirective } from './row-action/table-row-action.directive';
import { PuiTableRowDirective } from './row/table-row.directive';
import { PuiTableSortButtonComponent } from './sort/table-sort.component';
import { PuiTableEmptyComponent } from './state/table-empty.component';
import { PuiTableLoadingComponent } from './state/table-loading.component';
import { PuiTableStatusComponent } from './state/table-status.component';
import { TableViewSource } from './table-view-source';
import { PuiTableDirective } from './table.directive';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

interface Item {
    id: number;
    name: string;
}

const ITEMS: Item[] = Array.from({ length: 45 }, (_, i) => ({ id: i + 1, name: `Item ${i + 1}` }));

const IMPORTS = [
    NgTemplateOutlet,
    PuiTableDirective,
    PuiTableHeaderDirective,
    PuiTableBodyDirective,
    PuiTableFooterDirective,
    PuiTableCaptionDirective,
    PuiTableRowDirective,
    PuiTableHeadDirective,
    PuiTableCellDirective,
    PuiTableHoverEmphasisDirective,
    PuiTableViewSourceDirective,
    PuiTableSortButtonComponent,
    PuiTableColumnLabelComponent,
    PuiTableColumnDefDirective,
    PuiTableHeaderCellDefDirective,
    PuiTableCellDefDirective,
    PuiTableFooterCellDefDirective,
    PuiTableEmptyComponent,
    PuiTableLoadingComponent,
    PuiTableStatusComponent,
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

/** Waits for the debounced loading of the view source and change detection */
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

describe('Composable PuiTable', () => {
    afterEach(() => {
        TestBed.resetTestingModule();
    });

    it('renders composable parts with TableViewSource, sorting, and pagination', async () => {
        @Component({
            imports: IMPORTS,
            template: `<div [puiTableViewSource]="viewSource" #vs="puiTableViewSource">
                <table puiTable>
                    <thead puiTableHeader>
                        <tr puiTableRow>
                            <th puiTableHead>
                                <pui-table-sort column="id" [sortable]="true" columnLabel="Identifier" />
                            </th>
                            <th puiTableHead>
                                <pui-table-sort [column]="viewSource.columns.name" [sortable]="false" />
                            </th>
                        </tr>
                    </thead>
                    <tbody puiTableBody>
                        @for (item of vs.items(); track item.id) {
                            <tr puiTableRow>
                                <td puiTableCell>{{ item.id }}</td>
                                <td puiTableCell>{{ item.name }}</td>
                            </tr>
                        }
                    </tbody>
                </table>
                <div puiTableFooter>
                    <pui-table-pagination [pageSize]="10" (currentPageChange)="pageChanges.push($event)">
                        <pui-table-page-size [pageSizeOptions]="[10, 20]">Page size</pui-table-page-size>
                    </pui-table-pagination>
                </div>
                <pui-table-status />
            </div>`,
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
        expect(viewSource.columns.name?.sortable).toBe(false);

        const headers = queryAll(fixture, 'th[puiTableHead]');
        expect(headers[0].textContent).toContain('Identifier');
        expect(headers[1].textContent).toContain('name');
        expect(headers[0].getAttribute('role')).toBe('columnheader');
        expect(query(fixture, 'table[puiTable]').getAttribute('role')).toBe('table');

        // Pagination: page size input is applied, 10 body rows rendered
        expect(queryAll(fixture, 'tbody tr[puiTableRow]').length).toBe(10);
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

        // Page size keeps first item of current page displayed
        const pageSizeSelect = query<HTMLSelectElement>(fixture, 'pui-table-page-size select');
        expect(query<HTMLLabelElement>(fixture, 'pui-table-page-size label').htmlFor).toBe(pageSizeSelect.id);
        expect(pageSizeSelect.value).toBe('10');
        pageSizeSelect.value = '20';
        pageSizeSelect.dispatchEvent(new Event('change'));
        await settle(fixture);
        expect(loadFn.mock.calls.at(-1)?.[0]).toEqual(expect.objectContaining({ skip: 40, take: 20 }));
        expect(queryAll(fixture, 'tbody tr[puiTableRow]').length).toBe(5);

        // Sorting
        headers[0].querySelector('button')!.click();
        await settle(fixture);
        expect(viewSource.columns.id?.sortDir).toBe(OrderDirection.Desc);
        expect(headers[0].getAttribute('aria-sort')).toBe('descending');

        headers[0].querySelector('button')!.click();
        await settle(fixture);
        expect(viewSource.columns.id?.sortDir).toBe(OrderDirection.Asc);
        expect(headers[0].getAttribute('aria-sort')).toBe('ascending');
        expect(headers[1].hasAttribute('aria-sort')).toBe(false);
        expect(headers[1].querySelector('button')!.disabled).toBe(true);
    });

    it('supports standalone sorting without TableViewSource', async () => {
        @Component({
            imports: IMPORTS,
            template: `<table puiTable>
                <thead puiTableHeader>
                    <tr puiTableRow>
                        <th puiTableHead align="right">
                            <pui-table-sort [(sortDirection)]="dir">Amount</pui-table-sort>
                        </th>
                    </tr>
                </thead>
            </table>`,
        })
        class HostComponent {
            readonly dir = signal<OrderDirection | null>(null);
        }

        const fixture = createFixture(HostComponent);
        await fixture.whenStable();

        const th = query(fixture, 'th[puiTableHead]');
        const btn = query<HTMLButtonElement>(fixture, 'pui-table-sort button');
        expect(btn.classList).toContain('flex-row-reverse');
        expect(th.hasAttribute('aria-sort')).toBe(false);

        btn.click();
        await fixture.whenStable();
        expect(fixture.componentInstance.dir()).toBe(OrderDirection.Desc);
        expect(th.getAttribute('aria-sort')).toBe('descending');

        btn.click();
        await fixture.whenStable();
        expect(fixture.componentInstance.dir()).toBe(OrderDirection.Asc);
        expect(th.getAttribute('aria-sort')).toBe('ascending');
    });

    it('supports declarative column definitions and dynamic column ordering', async () => {
        @Component({
            imports: IMPORTS,
            template: `<table puiTable #table="puiTable">
                <ng-container puiTableColumnDef="id" align="right">
                    <ng-template puiTableHeaderCellDef>ID</ng-template>
                    <ng-template puiTableCellDef let-item>#{{ item.id }}</ng-template>
                    <ng-template puiTableFooterCellDef>Total</ng-template>
                </ng-container>
                <ng-container puiTableColumnDef="name">
                    <ng-template puiTableHeaderCellDef>Name</ng-template>
                    <ng-template puiTableCellDef let-item>{{ item.name }}</ng-template>
                    <ng-template puiTableFooterCellDef>{{ rows.length }}</ng-template>
                </ng-container>

                <thead puiTableHeader>
                    <tr puiTableRow>
                        @for (col of table.resolveColumns(columns()); track col.name()) {
                            <th puiTableHead [align]="col.align()">
                                @if (col.headerCellDef(); as header) {
                                    <ng-container *ngTemplateOutlet="header.template; context: { $implicit: col }" />
                                }
                            </th>
                        }
                    </tr>
                </thead>
                <tbody puiTableBody>
                    @for (item of rows; track item.id; let i = $index) {
                        <tr puiTableRow>
                            @for (col of table.resolveColumns(columns()); track col.name()) {
                                <td puiTableCell [align]="col.align()">
                                    @if (col.cellDef(); as cell) {
                                        <ng-container
                                            *ngTemplateOutlet="
                                                cell.template;
                                                context: { $implicit: item, index: i, column: col }
                                            "
                                        />
                                    }
                                </td>
                            }
                        </tr>
                    }
                </tbody>
                <tfoot puiTableFooter>
                    <tr puiTableRow>
                        @for (col of table.resolveColumns(columns()); track col.name()) {
                            <td puiTableCell [align]="col.align()">
                                @if (col.footerCellDef(); as footer) {
                                    <ng-container *ngTemplateOutlet="footer.template; context: { $implicit: col }" />
                                }
                            </td>
                        }
                    </tr>
                </tfoot>
            </table>`,
        })
        class HostComponent {
            readonly columns = signal<string[]>(['id', 'name']);
            readonly rows = ITEMS.slice(0, 2);
        }

        const fixture = createFixture(HostComponent);
        await fixture.whenStable();

        expect(queryAll(fixture, 'th').map((el) => el.textContent?.trim())).toEqual(['ID', 'Name']);
        expect(queryAll(fixture, 'tbody tr:first-child td').map((el) => el.textContent?.trim())).toEqual([
            '#1',
            'Item 1',
        ]);
        expect(queryAll(fixture, 'tfoot td').map((el) => el.textContent?.trim())).toEqual(['Total', '2']);
        expect(query(fixture, 'tfoot td').getAttribute('data-footer')).toBe('true');

        // Reorder and hide columns dynamically
        fixture.componentInstance.columns.set(['name']);
        await fixture.whenStable();
        expect(queryAll(fixture, 'th').map((el) => el.textContent?.trim())).toEqual(['Name']);
        expect(queryAll(fixture, 'tbody tr:first-child td').map((el) => el.textContent?.trim())).toEqual(['Item 1']);
    });

    it('supports standalone pagination without a TableViewSource', async () => {
        @Component({
            imports: [PuiTablePaginationComponent, PuiTablePageSizeComponent],
            template: `<pui-table-pagination [totalItems]="50" [pageSize]="10" (currentPageChange)="pages.push($event)">
                <pui-table-page-size [pageSizeOptions]="[10, 25]">Items per page</pui-table-page-size>
            </pui-table-pagination>`,
        })
        class HostComponent {
            readonly pages: number[] = [];
        }

        const fixture = createFixture(HostComponent);
        await fixture.whenStable();

        expect(query(fixture, 'pui-table-pagination').textContent).toContain('5');
        query<HTMLButtonElement>(fixture, '.pagination-next').click();
        await fixture.whenStable();
        expect(fixture.componentInstance.pages).toEqual([2]);
    });

    it('renders loading, empty states, and screen-reader status notifications', async () => {
        @Component({
            imports: IMPORTS,
            template: `<div [puiTableViewSource]="viewSource()" #vs="puiTableViewSource">
                <table puiTable>
                    <thead puiTableHeader>
                        <tr puiTableRow>
                            <th puiTableHead>ID</th>
                        </tr>
                    </thead>
                    <tbody puiTableBody>
                        @if (vs.busyAndNoItems()) {
                            <tr puiTableRow>
                                <td puiTableCell [noPadding]="true" colspan="100"><pui-table-loading /></td>
                            </tr>
                        }
                        @if (vs.busy() === false && vs.noItems() === true) {
                            <tr puiTableRow>
                                <td puiTableCell [noPadding]="true" colspan="100">
                                    <pui-table-empty [message]="noItemsMessage()" />
                                </td>
                            </tr>
                        }
                    </tbody>
                </table>
                <pui-table-status [noItemsMessage]="noItemsMessage()" />
            </div>`,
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

        const table = query(fixture, 'table[puiTable]');
        expect(table.getAttribute('data-busy')).toBe('true');
        expect(table.querySelector('pui-icon-spinner')).not.toBeNull();

        fixture.componentInstance.viewSource.set(fixture.componentInstance.emptySource);
        await settle(fixture);
        expect(table.getAttribute('data-busy')).toBeNull();
        expect(table.querySelector('pui-icon-spinner')).toBeNull();
        expect(table.querySelector('tbody')!.textContent).toContain('Practices.Labels_Table_NoEntries');

        fixture.componentInstance.noItemsMessage.set('Nothing here');
        await fixture.whenStable();
        expect(table.querySelector('tbody')!.textContent).toContain('Nothing here');
        expect(query(fixture, 'pui-table-status').textContent).toContain('Nothing here');
    });

    it('announces user interactions via PuiTableViewSourceDirective', async () => {
        @Component({
            imports: IMPORTS,
            template: `<div [puiTableViewSource]="null"></div>`,
        })
        class HostComponent {}

        const fixture = createFixture(HostComponent);
        await fixture.whenStable();
        const vs = fixture.debugElement.children[0].injector.get(PuiTableViewSourceDirective);

        expect(vs.interactionNotification()).toBeNull();
        vs.triggerInteractionEvent({ type: 'page', number: 2 });
        expect(vs.interactionNotification()).toEqual({
            type: 'page',
            number: 2,
            key: 'Practices.Labels_Table_Notification_Page',
        });
    });

    it('translates column labels reactively with PuiTableColumnLabelComponent', async () => {
        @Component({
            imports: IMPORTS,
            template: `<table puiTable [puiTableViewSource]="null" columnTranslationPrefix="Labels.">
                <thead puiTableHeader>
                    <tr puiTableRow>
                        <th puiTableHead><pui-table-column-label [column]="{ fieldName: 'name' }" /></th>
                        <th puiTableHead>
                            <pui-table-column-label [column]="{ columnLabelKey: 'Labels.Custom' }" />
                        </th>
                        <th puiTableHead [noPadding]="true">Plain</th>
                    </tr>
                </thead>
            </table>`,
        })
        class HostComponent {}

        const fixture = createFixture(HostComponent);
        const translate = TestBed.inject(TranslateService);
        translate.setTranslation('en', { Labels: { Name: 'Full Name', Custom: 'Custom Header' } });
        await firstValueFrom(translate.use('en'));
        await fixture.whenStable();

        const headers = queryAll(fixture, 'th[puiTableHead]');
        expect(headers[0].textContent!.trim()).toBe('Full Name');
        expect(headers[1].textContent!.trim()).toBe('Custom Header');
        expect(headers[2].textContent!.trim()).toBe('Plain');
        expect(headers[0].getAttribute('data-no-padding')).toBeNull();
        expect(headers[2].getAttribute('data-no-padding')).toBe('true');

        translate.setTranslation('de', { Labels: { Name: 'Vollständiger Name', Custom: 'Eigener Titel' } });
        await firstValueFrom(translate.use('de'));
        await fixture.whenStable();
        expect(headers[0].textContent!.trim()).toBe('Vollständiger Name');
    });

    it('applies cell, row, caption, and footer classes', async () => {
        @Component({
            imports: IMPORTS,
            template: `<table puiTable>
                <caption puiTableCaption>
                    Summary caption
                </caption>
                <tbody puiTableBody>
                    <tr puiTableRow>
                        <td puiTableCell align="center">A</td>
                        <td puiTableCell [noPadding]="true">B</td>
                    </tr>
                    <tr puiTableRow [borderBottom]="false" [borderTop]="true">
                        <td puiTableCell>C</td>
                    </tr>
                </tbody>
                <tfoot puiTableFooter>
                    <tr puiTableRow>
                        <td puiTableCell>Footer</td>
                    </tr>
                </tfoot>
            </table>`,
        })
        class HostComponent {}

        const fixture = createFixture(HostComponent);
        await fixture.whenStable();

        expect(query(fixture, 'caption[puiTableCaption]').textContent?.trim()).toBe('Summary caption');
        const rows = queryAll(fixture, 'tr[puiTableRow]');
        expect(rows[0].getAttribute('role')).toBe('row');

        const cells = queryAll(fixture, 'td[puiTableCell]');
        expect(cells[0].getAttribute('role')).toBe('cell');
        expect(cells[0].getAttribute('data-align')).toBe('center');
        expect(cells[0].getAttribute('data-no-padding')).toBeNull();
        expect(cells[0].getAttribute('data-border-bottom')).toBe('true');
        expect(cells[0].getAttribute('data-border-top')).toBeNull();
        expect(cells[1].getAttribute('data-no-padding')).toBe('true');
        expect(cells[1].getAttribute('data-align')).toBe('left');
        expect(cells[2].getAttribute('data-border-bottom')).toBe('false');
        expect(cells[2].getAttribute('data-border-top')).toBe('true');
        expect(cells[3].getAttribute('data-footer')).toBe('true');
        expect(cells[0].getAttribute('data-footer')).toBeNull();
        expect(query(fixture, 'tfoot[puiTableFooter]').getAttribute('role')).toBe('rowgroup');
    });

    it('triggers the row action when the row is clicked', async () => {
        @Component({
            imports: IMPORTS,
            template: `<table puiTable>
                <tbody puiTableBody>
                    <tr puiTableRow puiTableRowActionTrigger [puiTableRowActionTriggerDisabled]="disabled()">
                        <td puiTableCell>
                            <button puiTableRowAction (click)="actions = actions + 1">Open</button>
                        </td>
                        <td puiTableCell class="text">Text</td>
                        <td puiTableCell>
                            <pui-table-col-actions [showOptionsMenu]="showOptionsMenu()">
                                <button class="col-action" (click)="colActions = colActions + 1">Delete</button>
                            </pui-table-col-actions>
                        </td>
                    </tr>
                </tbody>
            </table>`,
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
        const row = query(fixture, 'tr[puiTableRow]');

        expect(row.classList).toContain('pui-table-row-action-trigger');
        expect(row.getAttribute('data-disabled')).toBeNull();

        query(fixture, '.text').click();
        expect(host.actions).toBe(1);

        query(fixture, '[puiTableRowAction]').click();
        expect(host.actions).toBe(2);

        query(fixture, '.col-action').click();
        expect(host.actions).toBe(2);
        expect(host.colActions).toBe(1);

        host.disabled.set(true);
        await fixture.whenStable();
        expect(row.getAttribute('data-disabled')).toBe('true');
        query(fixture, '.text').click();
        expect(host.actions).toBe(2);

        host.showOptionsMenu.set(true);
        await fixture.whenStable();
        expect(queryAll(fixture, '.col-action').length).toBe(1);
        expect(query(fixture, '.col-action').closest('.hidden')).not.toBeNull();
    });

    it('prefetches the next pages with the infinite scroll', async () => {
        const items = ITEMS.slice(0, 20);

        @Component({
            imports: IMPORTS,
            template: `<div [puiTableViewSource]="viewSource">
                <table puiTable>
                    <thead puiTableHeader>
                        <tr puiTableRow>
                            <th puiTableHead>ID</th>
                        </tr>
                    </thead>
                </table>
                <div puiTableFooter>
                    <pui-table-pagination-infinite-scroll [pageSize]="10" />
                </div>
            </div>`,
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

    it('supports CSS grid layout, column track sizes, cell colspan, and sticky header/footer', async () => {
        @Component({
            imports: IMPORTS,
            template: `<table
                puiTable
                [useGridLayout]="useGrid()"
                [useStickyHeader]="stickyHeader()"
                [useStickyFooter]="stickyFooter()"
            >
                <thead puiTableHeader>
                    <tr puiTableRow>
                        <th puiTableHead size="64px">ID</th>
                        <th puiTableHead class="w-full">Name</th>
                        <th puiTableHead class="w-1/4">Quarter</th>
                        <th puiTableHead>Auto</th>
                    </tr>
                </thead>
                <tbody puiTableBody>
                    <tr puiTableRow>
                        <td puiTableCell>1</td>
                        <td puiTableCell [colspan]="2">Span 2</td>
                        <td puiTableCell>End</td>
                    </tr>
                    <tr puiTableRow>
                        <td puiTableCell colspan="full">Full row</td>
                    </tr>
                </tbody>
                <tfoot puiTableFooter [sticky]="footerStickyOverride()">
                    <tr puiTableRow>
                        <td puiTableCell colspan="full">Footer</td>
                    </tr>
                </tfoot>
            </table>`,
        })
        class HostComponent {
            readonly useGrid = signal(false);
            readonly stickyHeader = signal(false);
            readonly stickyFooter = signal(false);
            readonly footerStickyOverride = signal<boolean | undefined>(undefined);
        }

        const fixture = createFixture(HostComponent);
        await fixture.whenStable();

        const table = query(fixture, 'table[puiTable]');
        const thead = query(fixture, 'thead[puiTableHeader]');
        const tfoot = query(fixture, 'tfoot[puiTableFooter]');
        const heads = queryAll(fixture, 'th[puiTableHead]');
        const bodyRows = queryAll(fixture, 'tbody tr[puiTableRow]');
        const bodyCells = queryAll(fixture, 'tbody td[puiTableCell]');

        // Standard table layout defaults
        expect(table.getAttribute('data-layout')).toBe('table');
        expect(table.style.getPropertyValue('--pui-table-cols-template')).toBe('');
        expect(heads[0].style.width).toBe('64px');
        expect(bodyCells[0].getAttribute('data-layout')).toBe('table');
        expect(bodyCells[0].getAttribute('data-border-bottom')).toBe('true');
        expect(bodyRows[0].getAttribute('data-layout')).toBe('table');
        expect(bodyCells[1].getAttribute('colspan')).toBe('2');
        expect(bodyCells[3].getAttribute('colspan')).toBe('100');

        // Switch to grid layout + sticky header/footer
        fixture.componentInstance.useGrid.set(true);
        fixture.componentInstance.stickyHeader.set(true);
        fixture.componentInstance.stickyFooter.set(true);
        await fixture.whenStable();

        expect(table.getAttribute('data-layout')).toBe('grid');
        expect(table.style.getPropertyValue('--pui-table-cols-template')).toBe('64px 1fr minmax(25%, 100%) auto');
        expect(heads[0].style.width).toBe('');
        expect(bodyRows[0].getAttribute('data-layout')).toBe('grid');
        expect(bodyRows[0].getAttribute('data-border-bottom')).toBe('true');
        expect(bodyCells[0].getAttribute('data-layout')).toBe('grid');
        expect(bodyCells[1].style.getPropertyValue('--pui-colspan')).toBe('2');
        expect(bodyCells[3].getAttribute('data-colspan')).toBe('full');
        expect(thead.getAttribute('data-sticky')).toBe('true');
        expect(tfoot.getAttribute('data-sticky')).toBe('true');

        // Per-footer sticky override
        fixture.componentInstance.footerStickyOverride.set(false);
        await fixture.whenStable();
        expect(tfoot.getAttribute('data-sticky')).toBeNull();
    });
});

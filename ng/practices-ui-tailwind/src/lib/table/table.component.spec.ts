import { setupZoneTestEnv } from 'jest-preset-angular/setup-env/zone';
import { describe, expect, it, jest } from '@jest/globals';
import { AsyncPipe } from '@angular/common';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OrderDirection } from '@nexplore/practices-ui';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { PuiTableCellComponent } from './cell/table-cell.component';
import { PuiTableColumnComponent } from './column/table-column.component';
import { PuiTableFooterComponent } from './footer/table-footer.component';
import { PuiTablePageSizeComponent } from './pagination/table-page-size.component';
import { PuiTablePaginationComponent } from './pagination/table-pagination.component';
import { PuiTableRowComponent } from './row/table-row.component';
import { TableViewSource } from './table-view-source';
import { PuiTableComponent } from './table.component';

setupZoneTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

interface Item {
    id: number;
    name: string;
}

const ITEMS: Item[] = Array.from({ length: 45 }, (_, i) => ({ id: i + 1, name: `Item ${i + 1}` }));

async function stabilize(fixture: { detectChanges(): void; whenStable(): Promise<unknown> }) {
    for (let i = 0; i < 3; i++) {
        fixture.detectChanges();
        await new Promise<void>((resolve) => setTimeout(resolve, 10));
        await fixture.whenStable();
    }
    fixture.detectChanges();
}

describe('PuiTableComponent', () => {
    it('renders columns, applies column inputs to the view source and pages the view source', async () => {
        @Component({
            standalone: true,
            imports: [
                AsyncPipe,
                PuiTableComponent,
                PuiTableColumnComponent,
                PuiTableRowComponent,
                PuiTableCellComponent,
                PuiTableFooterComponent,
                PuiTablePaginationComponent,
                PuiTablePageSizeComponent,
            ],
            template: `<pui-table [tableViewSource]="viewSource">
                <pui-table-column fieldName="id" [sortable]="true" columnLabel="Identifier"></pui-table-column>
                <pui-table-column fieldName="name"></pui-table-column>
                @for (item of viewSource.pageData$ | async; track item.id) {
                    <pui-table-row>
                        <pui-table-cell>{{ item.name }}</pui-table-cell>
                    </pui-table-row>
                }
                <pui-table-footer>
                    <pui-table-pagination [pageSize]="10">
                        <pui-table-page-size [pageSizeOptions]="[10, 20]">Page size</pui-table-page-size>
                    </pui-table-pagination>
                </pui-table-footer>
            </pui-table>`,
        })
        class HostComponent {
            readonly loadFn = jest.fn((params: { skip?: number; take?: number }) => {
                const skip = params.skip ?? 0;
                const take = params.take ?? ITEMS.length;
                return of({ data: ITEMS.slice(skip, skip + take), total: ITEMS.length });
            });
            readonly viewSource = new TableViewSource<Item>({ columns: ['id', 'name'] }, (params) =>
                this.loadFn(params),
            );
        }

        TestBed.configureTestingModule({ providers: [provideTranslateService()] });
        const fixture = TestBed.createComponent(HostComponent);
        await stabilize(fixture);

        const viewSource = fixture.componentInstance.viewSource;
        expect(viewSource.columns.id?.sortable).toBe(true);
        expect(viewSource.columns.id?.columnLabel).toBe('Identifier');
        expect(viewSource.columns.name?.sortable).toBeUndefined();

        const columnHeaders: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('pui-table-column'));
        expect(columnHeaders[0].textContent).toContain('Identifier');
        expect((fixture.nativeElement.querySelector('pui-table') as HTMLElement).getAttribute('role')).toBe('table');

        // Pagination: page size input is applied, 10 rows rendered
        expect(fixture.nativeElement.querySelectorAll('pui-table-row').length).toBe(10);
        const lastCall = fixture.componentInstance.loadFn.mock.calls.at(-1)?.[0];
        expect(lastCall?.take).toBe(10);
        expect(lastCall?.skip).toBe(0);

        // Next page
        (fixture.nativeElement.querySelector('.pagination-next') as HTMLButtonElement).click();
        await stabilize(fixture);
        expect(fixture.componentInstance.loadFn.mock.calls.at(-1)?.[0].skip).toBe(10);

        // Sorting
        (columnHeaders[0].querySelector('button') as HTMLButtonElement).click();
        await stabilize(fixture);
        expect(viewSource.columns.id?.sortDir).toBe(OrderDirection.Desc);
        expect(columnHeaders[0].getAttribute('aria-sort')).toBe('descending');

        (columnHeaders[0].querySelector('button') as HTMLButtonElement).click();
        await stabilize(fixture);
        expect(viewSource.columns.id?.sortDir).toBe(OrderDirection.Asc);
    });
});

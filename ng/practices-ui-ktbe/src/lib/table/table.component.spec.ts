import { AsyncPipe } from '@angular/common';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { OrderDirection } from '@nexplore/practices-ui';
import { provideTranslateService } from '@ngx-translate/core';
import { BehaviorSubject, firstValueFrom, of } from 'rxjs';

import { PuibeTableColumnComponent } from './column/table-column.component';
import { TableColumnItem, TableViewSource } from './table-view-source';
import { PuibeTableComponent } from './table.component';

interface Row {
    name: string;
    title: string;
    hidden: string;
}

function createViewSource(columns: TableColumnItem<Row>[] | null) {
    const viewSource = new TableViewSource<Row>({ columns: columns ?? [] }, () => of({ data: [], total: 0 }));
    if (columns === null) {
        viewSource.columns = null!;
    }
    return viewSource;
}

function render(template: string, columns: TableColumnItem<Row>[] | null) {
    @Component({
        imports: [AsyncPipe, PuibeTableComponent, PuibeTableColumnComponent],
        template,
    })
    class HostComponent {
        public readonly columns = columns;
        public readonly viewSource = createViewSource(columns);
        /** For a view source bound later: `[tableViewSource]="viewSource$ | async"`, then `viewSource$.next(viewSource)`. */
        public readonly viewSource$ = new BehaviorSubject<TableViewSource<Row> | null>(null);
        public readonly noValue = undefined;
    }

    TestBed.configureTestingModule({ providers: [provideTranslateService()] });

    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();

    return { fixture, host: fixture.componentInstance, viewSource: fixture.componentInstance.viewSource };
}

function getColumnComponent(fixture: ComponentFixture<unknown>) {
    return fixture.debugElement.query(By.directive(PuibeTableColumnComponent))
        .componentInstance as PuibeTableColumnComponent;
}

function createColumns(): TableColumnItem<Row>[] {
    return [
        { fieldName: 'name' },
        { fieldName: 'title', sortable: true },
        { fieldName: 'hidden', sortable: true, sortDir: OrderDirection.Desc },
    ];
}

describe('PuibeTableComponent', () => {
    describe('with static attributes on a puibe-table-column (set before [tableViewSource])', () => {
        it('keeps the columns of the view source and their default sort', () => {
            const columns = createColumns();
            const { viewSource } = render(
                `<puibe-table [tableViewSource]="viewSource">
                    <puibe-table-column columnLabel="Name" [field]="columns[0]" />
                    <puibe-table-column [field]="columns[1]" />
                </puibe-table>`,
                columns
            );

            expect(viewSource.columnsArray.slice(0, 3)).toEqual(columns);
            expect(viewSource.getQueryParams().orderings).toEqual([
                { field: 'hidden', direction: OrderDirection.Desc },
            ]);
        });

        it('merges a column defined by field name into the column of the view source, keeping its values and position', () => {
            const columns = createColumns();
            const { viewSource } = render(
                `<puibe-table [tableViewSource]="viewSource">
                    <puibe-table-column field="title" columnLabel="Title" />
                </puibe-table>`,
                columns
            );

            expect(viewSource.columnsArray).toEqual([
                { fieldName: 'name' },
                { fieldName: 'title', sortable: true, columnLabel: 'Title' },
                { fieldName: 'hidden', sortable: true, sortDir: OrderDirection.Desc },
            ]);
        });

        it('adds the columns defined only in the template to a view source without columns, as before', () => {
            const { viewSource } = render(
                `<puibe-table [tableViewSource]="viewSource">
                    <puibe-table-column field="name" columnLabel="Name" />
                    <puibe-table-column field="title" columnLabel="Title" />
                </puibe-table>`,
                []
            );

            expect(viewSource.columnsArray).toEqual([
                { fieldName: 'name', columnLabel: 'Name' },
                { fieldName: 'title', columnLabel: 'Title' },
            ]);
        });

        it('sorts by a column defined by field name, which is sortable in the view source', () => {
            const columns = createColumns();
            const { fixture, viewSource } = render(
                `<puibe-table [tableViewSource]="viewSource">
                    <puibe-table-column field="title" columnLabel="Title" />
                </puibe-table>`,
                columns
            );

            getColumnComponent(fixture).toggleDir();

            expect(viewSource.columns['title']?.sortDir).toBe(OrderDirection.Desc);
            expect(viewSource.getQueryParams().orderings).toEqual([{ field: 'title', direction: OrderDirection.Desc }]);
        });

        it('shows the label of the view source for a column defined by field name', async () => {
            const { fixture } = render(
                `<puibe-table [tableViewSource]="viewSource">
                    <puibe-table-column field="name" />
                </puibe-table>`,
                [{ fieldName: 'name', columnLabel: 'Name of the view source' }]
            );

            expect(await firstValueFrom(getColumnComponent(fixture).label$)).toBe('Name of the view source');
        });

        it('keeps the values of the view source bound later, when inputs are bound to undefined', () => {
            const columns = createColumns();
            const { fixture, host, viewSource } = render(
                `<puibe-table [tableViewSource]="viewSource$ | async">
                    <puibe-table-column field="hidden" [sortDir]="noValue" [columnLabel]="noValue" />
                </puibe-table>`,
                columns
            );

            host.viewSource$.next(viewSource);
            fixture.detectChanges();

            expect(viewSource.columns['hidden']).toEqual({
                fieldName: 'hidden',
                sortable: true,
                sortDir: OrderDirection.Desc,
            });
            expect(viewSource.getQueryParams().orderings).toEqual([
                { field: 'hidden', direction: OrderDirection.Desc },
            ]);
        });

        it('uses the columns of the template for a view source with columns null, as before', () => {
            const { viewSource } = render(
                `<puibe-table [tableViewSource]="viewSource">
                    <puibe-table-column field="name" columnLabel="Name" />
                </puibe-table>`,
                null
            );

            expect(viewSource.columnsArray).toEqual([{ fieldName: 'name', columnLabel: 'Name' }]);
        });

        it('does not fail when no view source is bound yet', () => {
            expect(() =>
                render(
                    `<puibe-table [tableViewSource]="null!">
                        <puibe-table-column field="name" columnLabel="Name" />
                    </puibe-table>`,
                    []
                )
            ).not.toThrow();
        });
    });
});

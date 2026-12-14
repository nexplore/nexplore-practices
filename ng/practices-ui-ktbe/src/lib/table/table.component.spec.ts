import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OrderDirection } from '@nexplore/practices-ui';
import { TranslateModule } from '@ngx-translate/core';
import { of } from 'rxjs';

import { PuibeTableColumnComponent } from './column/table-column.component';
import { TableColumnItem, TableViewSource } from './table-view-source';
import { PuibeTableComponent } from './table.component';

interface Row {
    name: string;
    title: string;
    hidden: string;
}

function render(template: string, columns: TableColumnItem<Row>[]) {
    @Component({
        imports: [PuibeTableComponent, PuibeTableColumnComponent],
        template,
    })
    class HostComponent {
        readonly columns = columns;
        readonly viewSource = new TableViewSource<Row>({ columns }, () => of({ data: [], total: 0 }));
    }

    TestBed.configureTestingModule({ imports: [TranslateModule.forRoot()] });

    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();

    return { fixture, viewSource: fixture.componentInstance.viewSource };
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

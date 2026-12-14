import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslateModule } from '@ngx-translate/core';
import { firstValueFrom, of } from 'rxjs';

import { TableColumnItem, TableViewSource } from '../table-view-source';
import { PuibeTableComponent } from '../table.component';
import { PuibeTableColumnTranslateDirective } from './table-column-translate.directive';
import { PuibeTableColumnComponent } from './table-column.component';

interface Row {
    name: string;
    title: string;
    other: string;
}

function createViewSource(column: TableColumnItem<Row>) {
    return new TableViewSource<Row>({ columns: [column] }, () => of({ data: [], total: 0 }));
}

function render(
    template: string,
    { column = { fieldName: 'name' } as TableColumnItem<Row>, withViewSource = true } = {}
) {
    @Component({
        imports: [PuibeTableComponent, PuibeTableColumnComponent, PuibeTableColumnTranslateDirective],
        template,
    })
    class HostComponent {
        readonly column = signal<TableColumnItem<Row>>(column);
        readonly viewSource = withViewSource ? createViewSource(column) : undefined;
    }

    TestBed.configureTestingModule({ imports: [TranslateModule.forRoot()] });

    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();

    const table = fixture.debugElement.children[0].componentInstance as PuibeTableComponent;
    const columnElement = fixture.nativeElement.querySelector('puibe-table-column') as HTMLElement;

    return { fixture, table, columnElement };
}

describe('PuibeTableColumnComponent', () => {
    describe.each([
        { order: 'inputs before [field]', attributes: 'columnLabel="Name" [sortable]="true" [field]="column()"' },
        { order: 'inputs after [field]', attributes: '[field]="column()" columnLabel="Name" [sortable]="true"' },
    ])('with $order', ({ attributes }) => {
        it('applies the inputs to the bound column of the view source, without adding a column', () => {
            const { fixture, columnElement } = render(
                `<puibe-table [tableViewSource]="viewSource"><puibe-table-column ${attributes} /></puibe-table>`
            );
            const viewSource = fixture.componentInstance.viewSource!;

            expect(viewSource.columnsArray).toEqual([{ fieldName: 'name', columnLabel: 'Name', sortable: true }]);
            expect(viewSource.columnsArray[0]).toBe(fixture.componentInstance.column());
            expect(columnElement.textContent?.trim()).toBe('Name');
            expect(columnElement.querySelector('[role="button"]')).not.toBeNull();
        });

        it('applies the inputs to the bound column without a view source, without adding a column', async () => {
            const { table, columnElement } = render(`<puibe-table><puibe-table-column ${attributes} /></puibe-table>`, {
                withViewSource: false,
            });

            expect(await firstValueFrom(table.columns$)).toEqual([
                { fieldName: 'name', columnLabel: 'Name', sortable: true },
            ]);
            expect(columnElement.textContent?.trim()).toBe('Name');
        });
    });

    it('applies translateParams set before [field] to the bound column', () => {
        const { fixture } = render(
            `<puibe-table [tableViewSource]="viewSource">
                <puibe-table-column translate [translateParams]="{ count: 2 }" [field]="column()" />
            </puibe-table>`,
            { column: { fieldName: 'name', columnLabelKey: 'Labels.Name' } }
        );

        expect(fixture.componentInstance.viewSource!.columnsArray).toEqual([
            { fieldName: 'name', columnLabelKey: 'Labels.Name', columnLabelKeyParams: { count: 2 } },
        ]);
    });

    it('applies the inputs to a column bound later to [field]', () => {
        const { fixture, columnElement } = render(
            `<puibe-table [tableViewSource]="viewSource"><puibe-table-column columnLabel="Name" [field]="column()" /></puibe-table>`
        );
        const viewSource = fixture.componentInstance.viewSource!;
        const otherColumn: TableColumnItem<Row> = { fieldName: 'other' };
        viewSource.upsertColumn(otherColumn);

        fixture.componentInstance.column.set(otherColumn);
        fixture.detectChanges();

        expect(viewSource.columnsArray).toEqual([
            { fieldName: 'name', columnLabel: 'Name' },
            { fieldName: 'other', columnLabel: 'Name' },
        ]);
        expect(columnElement.textContent?.trim()).toBe('Name');
    });

    it('adds a column for the inputs, when no column object is bound to [field]', () => {
        const { fixture } = render(
            `<puibe-table [tableViewSource]="viewSource"><puibe-table-column field="title" columnLabel="Title" /></puibe-table>`
        );

        expect(fixture.componentInstance.viewSource!.columnsArray).toEqual([
            { fieldName: 'name' },
            { fieldName: 'title', columnLabel: 'Title' },
        ]);
    });
});

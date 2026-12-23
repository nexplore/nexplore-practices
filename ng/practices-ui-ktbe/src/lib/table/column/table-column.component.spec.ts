import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OrderDirection } from '@nexplore/practices-ui';
import { provideTranslateService, TranslateLoader, TranslateService } from '@ngx-translate/core';
import { firstValueFrom, Observable, of, Subject } from 'rxjs';

import { TableColumnItem, TableViewSource } from '../table-view-source';
import { PuibeTableComponent } from '../table.component';
import { PuibeTableColumnTranslateDirective } from './table-column-translate.directive';
import { PuibeTableColumnComponent } from './table-column.component';

interface Row {
    name: string;
    title: string;
    other: string;
}

function createViewSource(columns: TableColumnItem<Row>[]) {
    return new TableViewSource<Row>({ columns }, () => of({ data: [], total: 0 }));
}

function render(
    template: string,
    {
        column = { fieldName: 'name' },
        columns = undefined,
        withViewSource = true,
    }: { column?: TableColumnItem<Row> | null; columns?: TableColumnItem<Row>[]; withViewSource?: boolean } = {}
) {
    @Component({
        imports: [PuibeTableComponent, PuibeTableColumnComponent, PuibeTableColumnTranslateDirective],
        template,
    })
    class HostComponent {
        public readonly column = signal<TableColumnItem<Row> | null>(column);
        public readonly sortDir = OrderDirection.Asc;
        public readonly noValue = undefined;
        public readonly nullValue = null;
        public readonly viewSource = withViewSource ? createViewSource(columns ?? (column ? [column] : [])) : undefined;
    }

    TestBed.configureTestingModule({ providers: [provideTranslateService()] });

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
            const viewSource = fixture.componentInstance.viewSource;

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

        expect(fixture.componentInstance.viewSource.columnsArray).toEqual([
            { fieldName: 'name', columnLabelKey: 'Labels.Name', columnLabelKeyParams: { count: 2 } },
        ]);
    });

    it('applies columnLabelKey and columnLabelKeyParams set before [field] to the bound column', () => {
        const { fixture } = render(
            `<puibe-table [tableViewSource]="viewSource">
                <puibe-table-column columnLabelKey="Labels.Name" [columnLabelKeyParams]="{ count: 2 }" [field]="column()" />
            </puibe-table>`
        );

        expect(fixture.componentInstance.viewSource.columnsArray).toEqual([
            { fieldName: 'name', columnLabelKey: 'Labels.Name', columnLabelKeyParams: { count: 2 } },
        ]);
    });

    it('keeps the inputs on the first bound column, and does not apply them to another column bound later, as before', () => {
        const { fixture } = render(
            `<puibe-table [tableViewSource]="viewSource"><puibe-table-column columnLabel="Name" [field]="column()" /></puibe-table>`
        );
        const viewSource = fixture.componentInstance.viewSource;
        const otherColumn: TableColumnItem<Row> = { fieldName: 'other' };
        viewSource.upsertColumn(otherColumn);

        fixture.componentInstance.column.set(otherColumn);
        fixture.detectChanges();

        expect(viewSource.columnsArray).toEqual([{ fieldName: 'name', columnLabel: 'Name' }, { fieldName: 'other' }]);
    });

    it('moves the inputs set before [field] to the first column, when [field] is null at first', () => {
        const nameColumn: TableColumnItem<Row> = { fieldName: 'name' };
        const { fixture, columnElement } = render(
            `<puibe-table [tableViewSource]="viewSource"><puibe-table-column columnLabel="Name" [field]="column()" /></puibe-table>`,
            { column: null, columns: [nameColumn] }
        );
        const viewSource = fixture.componentInstance.viewSource;

        fixture.componentInstance.column.set(nameColumn);
        fixture.detectChanges();

        expect(viewSource.columnsArray).toEqual([{ fieldName: 'name', columnLabel: 'Name' }]);
        expect(columnElement.textContent?.trim()).toBe('Name');
    });

    it('does not apply inputs set before [field] to undefined or null to the bound column, as before', () => {
        const { fixture, columnElement } = render(
            `<puibe-table [tableViewSource]="viewSource">
                <puibe-table-column [columnLabel]="noValue" [sortDir]="nullValue" [field]="column()" />
            </puibe-table>`,
            { column: { fieldName: 'name', columnLabel: 'Customer', sortable: true, sortDir: OrderDirection.Asc } }
        );

        expect(fixture.componentInstance.column()).toEqual({
            fieldName: 'name',
            columnLabel: 'Customer',
            sortable: true,
            sortDir: OrderDirection.Asc,
        });
        expect(columnElement.textContent?.trim()).toBe('Customer');
    });

    it('moves a sortDir set before [field] to the bound column and resets the other columns, like after [field]', () => {
        const { fixture } = render(
            `<puibe-table [tableViewSource]="viewSource">
                <puibe-table-column [sortDir]="sortDir" [sortable]="true" [field]="column()" />
            </puibe-table>`,
            { columns: [{ fieldName: 'name' }, { fieldName: 'title', sortable: true, sortDir: OrderDirection.Desc }] }
        );
        const viewSource = fixture.componentInstance.viewSource;

        expect(viewSource.columnsArray).toEqual([
            { fieldName: 'name', sortable: true, sortDir: OrderDirection.Asc },
            { fieldName: 'title', sortable: true, sortDir: null },
        ]);
    });

    it('shows the label of the bound column, not the one of another column of the view source with the same fieldName', () => {
        const { columnElement } = render(
            `<puibe-table [tableViewSource]="viewSource"><puibe-table-column [field]="column()" /></puibe-table>`,
            {
                column: { fieldName: 'name', columnLabel: 'Customer' },
                columns: [{ fieldName: 'name', columnLabelKey: 'Labels.Name' }],
            }
        );

        expect(columnElement.textContent?.trim()).toBe('Customer');
    });

    it('adds a column for the inputs, when no column object is bound to [field]', async () => {
        const { table } = render(
            `<puibe-table [tableViewSource]="viewSource">
                <puibe-table-column [field]="column()" />
                <puibe-table-column field="title" columnLabel="Title" />
            </puibe-table>`
        );

        expect(await firstValueFrom(table.columns$)).toContainEqual({ fieldName: 'title', columnLabel: 'Title' });
    });

    describe('keyboard', () => {
        function renderSortable() {
            const result = render(
                `<puibe-table [tableViewSource]="viewSource"><puibe-table-column [field]="column()" /></puibe-table>`,
                { column: { fieldName: 'name', sortable: true } }
            );
            const button = result.columnElement.querySelector<HTMLElement>('[role="button"]');
            return { ...result, button };
        }

        it.each([
            { name: 'Enter', key: 'Enter' },
            { name: 'Space', key: ' ' },
        ])('sorts with $name and prevents the default action', ({ key }) => {
            const { fixture, button } = renderSortable();

            const event = new KeyboardEvent('keydown', { key, cancelable: true });
            button.dispatchEvent(event);

            expect(fixture.componentInstance.viewSource.columnsArray[0].sortDir).toBe(OrderDirection.Desc);
            expect(event.defaultPrevented).toBe(true);
        });

        it('does not sort with other keys', () => {
            const { fixture, button } = renderSortable();

            button.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', cancelable: true }));

            expect(fixture.componentInstance.viewSource.columnsArray[0].sortDir).toBeUndefined();
        });
    });
});

class DelayedTranslateLoader implements TranslateLoader {
    public readonly translations = new Subject<Record<string, string>>();

    public getTranslation(): Observable<Record<string, string>> {
        return this.translations;
    }
}

@Component({
    imports: [PuibeTableComponent, PuibeTableColumnComponent],
    template: `
        <puibe-table>
            <puibe-table-column columnLabelKey="Labels.Name" />
            <puibe-table-column columnLabelKey="Labels.Count" [columnLabelKeyParams]="{ count: 3 }" />
        </puibe-table>
    `,
})
class TranslatedColumnsHostComponent {}

describe('PuibeTableColumnComponent with columnLabelKey', () => {
    function setup() {
        const loader = new DelayedTranslateLoader();
        TestBed.configureTestingModule({
            providers: [provideTranslateService({ loader: { provide: TranslateLoader, useValue: loader } })],
        });
        const translate = TestBed.inject(TranslateService);
        const fixture = TestBed.createComponent(TranslatedColumnsHostComponent);
        const labels = () =>
            Array.from(fixture.nativeElement.querySelectorAll('puibe-table-column') as NodeListOf<HTMLElement>).map(
                (column) => column.textContent?.trim()
            );
        return { loader, translate, fixture, labels };
    }

    it('should show the columnLabelKey translation once it is loaded and follow language changes', () => {
        const { loader, translate, fixture, labels } = setup();

        void translate.use('de');
        fixture.detectChanges();
        loader.translations.next({ 'Labels.Name': 'Name', 'Labels.Count': '{{count}} Stück' });
        fixture.detectChanges();

        expect(labels()).toEqual(['Name', '3 Stück']);

        void translate.use('fr');
        loader.translations.next({ 'Labels.Name': 'Nom', 'Labels.Count': '{{count}} pièces' });
        fixture.detectChanges();

        expect(labels()).toEqual(['Nom', '3 pièces']);
    });
});

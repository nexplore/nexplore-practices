import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { IQueryParamsWithFilter, OrderDirection } from '@nexplore/practices-ui';
import {
    PUI_TABLE,
    PuiButtonDirective,
    PuiIconArrowComponent,
    PuiTwoColumnNavComponent,
    TableRow,
    TableSort,
    TableViewSource,
} from '@nexplore/practices-ui-tailwind';
import { map, timer } from 'rxjs';
import { TableExampleComponent } from './table-example/table-example.component';

export interface SampleModel {
    id: number;
    name: string;
    created: Date;
}

function generateItem<TItem>(i: number) {
    return { id: i, name: `Eintrag ${i}`, created: new Date() } as TItem;
}

function generateSampleData<TItem = SampleModel>(size: number, generateItemFn = generateItem<TItem>) {
    const data: TItem[] = [];
    for (let i = 0; i < size; i++) {
        data.push(generateItemFn(i));
    }

    return data as TItem[];
}

export const tableSampleLoadFn = <TItem = SampleModel, TFilter = any>(
    params: IQueryParamsWithFilter<TFilter>,
    size: number,
    generateItemFn = generateItem<TItem>,
    timeout = 1000,
) => {
    let data = generateSampleData(size, generateItemFn);

    const ordering = params.orderings?.[0];
    if (ordering) {
        const field = ordering.field as keyof TItem;
        data = data.sort((a, b) => {
            return ordering.direction === OrderDirection.Asc
                ? a[field] > b[field]
                    ? 1
                    : -1
                : b[field] > a[field]
                  ? 1
                  : -1;
        });
    }

    if (params.filter) {
        data = data.filter((d) => {
            return Object.entries(params.filter as object).every(([key, value]) =>
                value === null ? true : d[key]?.toString()?.includes(value?.toString()),
            );
        });
    }

    if (params.skip != null && params.take != null) {
        data = data.slice(params.skip, params.skip + params.take);
    }

    return timer(timeout).pipe(
        map(() => ({
            data,
            total: size,
        })),
    );
};

@Component({
    standalone: true,
    selector: 'app-tables',
    templateUrl: './tables.component.html',
    imports: [
        PUI_TABLE,
        PuiButtonDirective,
        PuiIconArrowComponent,
        PuiTwoColumnNavComponent,
        TableExampleComponent,
        DatePipe,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TablesComponent {
    readonly rowId = (item: SampleModel) => item.id;

    readonly staticRows = [
        { h1: 'A1', h2: 'A2', h3: 'A3', h4: 'A4' },
        { h1: 'B1', h2: 'B2', h3: 'B3', h4: 'B4' },
    ];

    readonly localRows = generateSampleData(23);
    readonly localSort = signal<readonly TableSort[]>([{ id: 'name', direction: 'asc' }]);
    readonly localSizes = signal<Readonly<Record<string, number>>>({});

    tableSource1 = new TableViewSource<SampleModel>({ columns: ['id', 'name', 'created'] }, (params) =>
        tableSampleLoadFn(params, 5),
    );

    tableSource2 = new TableViewSource<SampleModel>({ columns: ['id', 'name', 'created'] }, (params) =>
        tableSampleLoadFn(params, 5),
    );
    readonly selected2 = signal<readonly SampleModel[]>([]);

    tableSource3 = new TableViewSource<SampleModel>({ columns: ['id', 'name', 'created'] }, (params) =>
        tableSampleLoadFn(params, 50, undefined, 50),
    );
    readonly selected3 = signal<readonly SampleModel[]>([]);

    tableSource4 = new TableViewSource<SampleModel>({ columns: ['id', 'name', 'created'] }, (params) =>
        tableSampleLoadFn(params, 1000),
    );

    tableSource8 = new TableViewSource<SampleModel>(
        { columns: ['id', 'name', 'created'] },
        (params) => tableSampleLoadFn(params, 100),
        { take: 30 },
    );

    readonly count = (rows: readonly TableRow<SampleModel>[]) => rows.length;
}

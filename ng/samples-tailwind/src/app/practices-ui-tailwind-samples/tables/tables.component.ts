import { AsyncPipe, DatePipe, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { IQueryParamsWithFilter, OrderDirection } from '@nexplore/practices-ui';
import {
    PuiCheckboxComponent,
    PuiIconArrowComponent,
    PuiSelectableDirective,
    PuiSelectAllIndeterminateEvent,
    PuiSelectionDirective,
    PuiTableBodyDirective,
    PuiTableCellDefDirective,
    PuiTableCellDirective,
    PuiTableColActionsComponent,
    PuiTableColumnDefDirective,
    PuiTableColumnLabelComponent,
    PuiTableDirective,
    PuiTableFooterDirective,
    PuiTableHeadDirective,
    PuiTableHeaderCellDefDirective,
    PuiTableHeaderDirective,
    PuiTableHoverEmphasisDirective,
    PuiTableLoadingComponent,
    PuiTablePageSizeComponent,
    PuiTablePaginationComponent,
    PuiTablePaginationInfiniteScrollComponent,
    PuiTableRowActionDirective,
    PuiTableRowActionTriggerDirective,
    PuiTableRowDirective,
    PuiTableSelectableDirective,
    PuiTableSelectionCheckboxComponent,
    PuiTableSelectionDirective,
    PuiTableSortButtonComponent,
    PuiTableStatusComponent,
    PuiTableViewSourceDirective,
    PuiTwoColumnNavComponent,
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
        PuiTableDirective,
        PuiTableHeaderDirective,
        PuiTableBodyDirective,
        PuiTableFooterDirective,
        PuiTableHeadDirective,
        PuiTableRowDirective,
        PuiTableCellDirective,
        PuiTableViewSourceDirective,
        PuiTableSortButtonComponent,
        PuiTableColumnLabelComponent,
        PuiTableColumnDefDirective,
        PuiTableHeaderCellDefDirective,
        PuiTableCellDefDirective,
        PuiTableLoadingComponent,
        PuiTableStatusComponent,
        PuiTableHoverEmphasisDirective,
        PuiSelectionDirective,
        PuiSelectableDirective,
        PuiTableSelectableDirective,
        PuiTableSelectionDirective,
        PuiTableSelectionCheckboxComponent,
        PuiTablePaginationComponent,
        PuiTablePageSizeComponent,
        PuiTablePaginationInfiniteScrollComponent,
        PuiTableRowActionTriggerDirective,
        PuiTableRowActionDirective,
        PuiTableColActionsComponent,
        PuiIconArrowComponent,
        PuiCheckboxComponent,
        PuiTwoColumnNavComponent,
        TableExampleComponent,
        AsyncPipe,
        DatePipe,
        NgTemplateOutlet,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TablesComponent {
    tableSource1 = new TableViewSource<SampleModel>(
        {
            columns: ['id', 'name', 'created'],
        },
        (params) => tableSampleLoadFn(params, 5),
    );

    tableSource2 = new TableViewSource<SampleModel>(
        {
            columns: ['id', 'name', 'created'],
        },
        (params) => tableSampleLoadFn(params, 5),
    );
    readonly selectedItem2 = signal<SampleModel | null | undefined>(null);

    tableSource3 = new TableViewSource<SampleModel>(
        {
            columns: ['id', 'name', 'created'],
        },
        (params) => tableSampleLoadFn(params, 50, undefined, 50),
    );
    readonly selectedItems3 = signal<SampleModel[] | null | undefined>(null);
    readonly useClickableRows3 = signal(false);
    readonly isAllSelected = signal<boolean | null>(null);
    readonly isAllSelectedIndeterminate = signal<string | null>(null);

    onSelectAll(value: boolean) {
        this.isAllSelected.set(value);
        this.isAllSelectedIndeterminate.set(null);
    }

    onSelectAllIndeterminate(value: PuiSelectAllIndeterminateEvent) {
        this.isAllSelectedIndeterminate.set(JSON.stringify(value));
    }

    tableSource4 = new TableViewSource<SampleModel>(
        {
            columns: ['id', 'name', 'created'],
        },
        (params) => tableSampleLoadFn(params, 1000),
    );

    tableSource5 = new TableViewSource<SampleModel>(
        {
            columns: {
                id: { sortable: false },
                name: { sortable: true },
                created: { sortable: true },
            },
        },
        (params) => tableSampleLoadFn(params, 5),
    );

    tableSource6 = new TableViewSource<SampleModel>(
        {
            columns: {
                id: { sortable: false },
                name: { sortable: true },
                created: { sortable: true },
            },
        },
        (params) => tableSampleLoadFn(params, 5),
    );

    tableSource7 = new TableViewSource<SampleModel>(
        {
            columns: {
                id: { sortable: false },
                name: { sortable: true },
                created: { sortable: true },
            },
        },
        (params) => tableSampleLoadFn(params, 5),
    );

    tableSource8 = new TableViewSource<SampleModel>(
        {
            columns: ['id', 'name', 'created'],
        },
        (params) => tableSampleLoadFn(params, 100),
        { take: 30 },
    );

    tableSource9 = new TableViewSource<SampleModel>(
        {
            columns: ['id', 'name', 'created'],
        },
        (params) => tableSampleLoadFn(params, 5),
    );

    tableSource10 = new TableViewSource<SampleModel>(
        {
            columns: ['id', 'name', 'created'],
        },
        (params) => tableSampleLoadFn(params, 5),
    );
}

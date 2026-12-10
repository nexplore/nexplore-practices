import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
    PuiTableBodyDirective,
    PuiTableCellDirective,
    PuiTableColumnLabelComponent,
    PuiTableDirective,
    PuiTableFooterDirective,
    PuiTableHeadDirective,
    PuiTableHeaderDirective,
    PuiTableHoverEmphasisDirective,
    PuiTablePaginationInfiniteScrollComponent,
    PuiTableRowActionTriggerDirective,
    PuiTableRowDirective,
    PuiTableSortButtonComponent,
    PuiTableViewSourceDirective,
    TableViewSource,
} from '@nexplore/practices-ui-tailwind';
import { SampleModel, tableSampleLoadFn } from '../tables/tables.component';

@Component({
    standalone: true,
    selector: 'app-tables-infinite-scrolling',
    templateUrl: './tables-infinite-scrolling.component.html',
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
        PuiTableHoverEmphasisDirective,
        PuiTableRowActionTriggerDirective,
        PuiTablePaginationInfiniteScrollComponent,
        DatePipe,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TablesInfiniteScrollingComponent {
    tableSource = new TableViewSource<SampleModel>(
        {
            columns: ['id', 'name', 'created'],
        },
        (params) => tableSampleLoadFn(params, 300),
        { take: 30 },
    );
}

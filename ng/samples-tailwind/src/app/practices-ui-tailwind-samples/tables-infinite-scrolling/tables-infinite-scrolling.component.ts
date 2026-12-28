import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PUI_TABLE, TableViewSource } from '@nexplore/practices-ui-tailwind';
import { createTableLoader, generateSampleData, SampleModel } from '../tables/table-data';

@Component({
    standalone: true,
    selector: 'app-tables-infinite-scrolling',
    templateUrl: './tables-infinite-scrolling.component.html',
    imports: [PUI_TABLE, DatePipe],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TablesInfiniteScrollingComponent {
    readonly rowId = (item: SampleModel) => item.id;

    tableSource = new TableViewSource<SampleModel>(
        {
            columns: ['id', 'name', 'created'],
        },
        createTableLoader(generateSampleData(300)),
        { take: 30 }
    );
}

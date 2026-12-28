import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
    PUI_TABLE,
    PuiButtonDirective,
    PuiIconComponent,
    PuiTwoColumnNavComponent,
    TableRow,
    TableSort,
    TableViewSource,
} from '@nexplore/practices-ui-tailwind';
import { createTableLoader, generateSampleData, SampleModel } from './table-data';
import { TableExampleComponent } from './table-example/table-example.component';

@Component({
    standalone: true,
    selector: 'app-tables',
    templateUrl: './tables.component.html',
    imports: [
        PUI_TABLE,
        PuiButtonDirective,
        PuiIconComponent,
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

    tableSource1 = new TableViewSource<SampleModel>(
        { columns: ['id', 'name', 'created'] },
        createTableLoader(generateSampleData(5))
    );

    tableSource2 = new TableViewSource<SampleModel>(
        { columns: ['id', 'name', 'created'] },
        createTableLoader(generateSampleData(5))
    );
    readonly selected2 = signal<readonly SampleModel[]>([]);

    tableSource3 = new TableViewSource<SampleModel>(
        { columns: ['id', 'name', 'created'] },
        createTableLoader(generateSampleData(50), 50)
    );
    readonly selected3 = signal<readonly SampleModel[]>([]);

    tableSource4 = new TableViewSource<SampleModel>(
        { columns: ['id', 'name', 'created'] },
        createTableLoader(generateSampleData(1000))
    );

    tableSource8 = new TableViewSource<SampleModel>(
        { columns: ['id', 'name', 'created'] },
        createTableLoader(generateSampleData(100)),
        { take: 30 }
    );

    readonly count = (rows: readonly TableRow<SampleModel>[]) => rows.length;
}

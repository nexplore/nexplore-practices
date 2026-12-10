import { DialogRef } from '@angular/cdk/dialog';
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
    PuiButtonDirective,
    PUI_TABLE,
    PuiCheckboxComponent,
    PuiModalComponent,
    PuiModalFooterActionDirective,
    PuiModalSubtitleComponent,
    PuiModalTitleComponent,
    TableViewSource,
} from '@nexplore/practices-ui-tailwind';
import { SampleModel, tableSampleLoadFn } from '../tables/tables.component';

@Component({
    selector: 'app-modal-table',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        DatePipe,
        PuiModalComponent,
        PuiModalTitleComponent,
        PuiModalSubtitleComponent,
        PuiModalFooterActionDirective,
        PuiButtonDirective,
        PuiCheckboxComponent,
        PUI_TABLE,
    ],
    template: `
        <pui-modal class="block h-[80vh] w-[900px] max-w-full" [enableContentScroll]="enableContentScroll()">
            <pui-modal-title>Modal with scrollable table</pui-modal-title>
            <pui-modal-subtitle class="flex gap-6">
                <pui-checkbox [(checked)]="enableContentScroll" [inline]="true" label="enableContentScroll" />
            </pui-modal-subtitle>
            <div puiModalContent>
                <pui-grid-table
                    class="min-h-full"
                    label="Entries"
                    [puiTableViewSource]="tableSource"
                    [rowId]="rowId"
                    puiSelection="single"
                    [(selected)]="selected"
                >
                    <pui-column name="id" label="Id" size="auto" />
                    <pui-column name="name" label="Name" size="1fr" sortable />
                    <pui-column name="created" label="Created" size="auto" sortable>
                        <span *puiCell="let item">{{ item.created | date }}</span>
                    </pui-column>

                    <pui-table-pagination showFirstAndLastPageButton>
                        <pui-table-page-size>Items per page</pui-table-page-size>
                    </pui-table-pagination>
                </pui-grid-table>
            </div>
            <button puiModalFooterAction puiButton variant="primary" (click)="dialogRef.close(selected()[0])">
                OK
            </button>
            <button puiModalFooterAction puiButton (click)="dialogRef.close()">Cancel</button>
            <p puiModalFooterStatus>Selected: {{ selected()[0]?.name ?? 'None' }}</p>
        </pui-modal>
    `,
})
export class AppModalTableComponent {
    readonly dialogRef = inject(DialogRef);

    readonly rowId = (item: SampleModel) => item.id;
    readonly selected = signal<readonly SampleModel[]>([]);
    readonly enableContentScroll = signal(true);

    readonly tableSource = new TableViewSource<SampleModel>(
        {
            columns: ['id', 'name', 'created'],
        },
        (params) => tableSampleLoadFn(params, 100, undefined, 50),
    );
}

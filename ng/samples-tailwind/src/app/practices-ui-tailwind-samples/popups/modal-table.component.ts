import { DialogRef } from '@angular/cdk/dialog';
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
    PuiButtonDirective,
    PuiCheckboxComponent,
    PuiDataTableComponent,
    PuiModalComponent,
    PuiModalFooterActionDirective,
    PuiModalSubtitleComponent,
    PuiModalTitleComponent,
    PuiTableCellDefDirective,
    PuiTableColumnDefDirective,
    PuiTablePageSizeComponent,
    PuiTablePaginationComponent,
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
        PuiDataTableComponent,
        PuiTableColumnDefDirective,
        PuiTableCellDefDirective,
        PuiTablePaginationComponent,
        PuiTablePageSizeComponent,
    ],
    template: `
        <pui-modal class="block h-[80vh] w-[900px] max-w-full" [enableContentScroll]="enableContentScroll()">
            <pui-modal-title>Modal with scrollable table</pui-modal-title>
            <pui-modal-subtitle class="flex gap-6">
                <pui-checkbox [(checked)]="useGridLayout" [inline]="true" label="useGridLayout" />
                <pui-checkbox [(checked)]="enableContentScroll" [inline]="true" label="enableContentScroll" />
            </pui-modal-subtitle>
            <div puiModalContent>
                <pui-data-table
                    class="min-h-full"
                    tableClass="min-h-full w-full"
                    [tableViewSource]="tableSource"
                    [trackBy]="trackById"
                    [layout]="useGridLayout() ? 'grid' : 'table'"
                    [stickyHeader]="true"
                    [stickyFooter]="true"
                    selectable="single"
                    [(selectedItem)]="selectedItem"
                >
                    <ng-container puiTableColumnDef="id" size="auto" [sortable]="false" />
                    <ng-container puiTableColumnDef="name" size="1fr" />
                    <ng-container puiTableColumnDef="created" size="auto">
                        <ng-template puiTableCellDef let-item>{{ item.created | date }}</ng-template>
                    </ng-container>

                    <pui-table-pagination [showFirstAndLastPageButton]="true">
                        <pui-table-page-size>Items per page </pui-table-page-size>
                    </pui-table-pagination>
                </pui-data-table>
            </div>
            <button puiModalFooterAction puiButton variant="primary" (click)="dialogRef.close(selectedItem())">
                OK
            </button>
            <button puiModalFooterAction puiButton (click)="dialogRef.close()">Cancel</button>
            <p puiModalFooterStatus>Selected: {{ selectedItem()?.name ?? 'None' }}</p>
        </pui-modal>
    `,
})
export class AppModalTableComponent {
    readonly dialogRef = inject(DialogRef);

    readonly trackById = (_index: number, item: SampleModel) => item.id;
    readonly selectedItem = signal<SampleModel | null | undefined>(null);
    readonly useGridLayout = signal(true);
    readonly enableContentScroll = signal(true);

    readonly tableSource = new TableViewSource<SampleModel>(
        {
            columns: ['id', 'name', 'created'],
        },
        (params) => tableSampleLoadFn(params, 100, undefined, 50),
    );
}

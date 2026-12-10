import { DialogRef } from '@angular/cdk/dialog';
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
    PuiButtonDirective,
    PuiCheckboxComponent,
    PuiModalComponent,
    PuiModalFooterActionDirective,
    PuiModalSubtitleComponent,
    PuiModalTitleComponent,
    PuiSelectableDirective,
    PuiSelectionDirective,
    PuiTableBodyDirective,
    PuiTableCellDirective,
    PuiTableColumnLabelComponent,
    PuiTableDirective,
    PuiTableFooterDirective,
    PuiTableHeadDirective,
    PuiTableHeaderDirective,
    PuiTablePageSizeComponent,
    PuiTablePaginationComponent,
    PuiTableRowDirective,
    PuiTableSelectableDirective,
    PuiTableSelectionDirective,
    PuiTableSortButtonComponent,
    PuiTableViewSourceDirective,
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
        PuiTablePaginationComponent,
        PuiTablePageSizeComponent,
        PuiSelectionDirective,
        PuiSelectableDirective,
        PuiTableSelectionDirective,
        PuiTableSelectableDirective,
    ],
    template: `
        <pui-modal class="block h-[80vh] w-[900px] max-w-full" [enableContentScroll]="enableContentScroll()">
            <pui-modal-title>Modal with scrollable table</pui-modal-title>
            <pui-modal-subtitle class="flex gap-6">
                <pui-checkbox [(checked)]="useGridLayout" [inline]="true" label="useGridLayout" />
                <pui-checkbox [(checked)]="enableContentScroll" [inline]="true" label="enableContentScroll" />
            </pui-modal-subtitle>
            <div puiModalContent [puiTableViewSource]="tableSource" #vs="puiTableViewSource">
                <table
                    puiTable
                    class="min-h-full w-full"
                    [useGridLayout]="useGridLayout()"
                    [useStickyHeader]="true"
                    [useStickyFooter]="true"
                    selectionMode="single"
                    [(selectedItem)]="selectedItem"
                >
                    <thead puiTableHeader>
                        <tr puiTableRow>
                            <th puiTableHead size="auto">
                                <pui-table-column-label [column]="tableSource.columns.id" />
                            </th>
                            <th puiTableHead size="1fr">
                                <pui-table-sort [column]="tableSource.columns.name" />
                            </th>
                            <th puiTableHead size="auto">
                                <pui-table-sort [column]="tableSource.columns.created" />
                            </th>
                        </tr>
                    </thead>
                    <tbody puiTableBody>
                        @for (item of vs.items(); track item.id) {
                            <tr puiTableRow [selectable]="item">
                                <td puiTableCell>{{ item.id }}</td>
                                <td puiTableCell>{{ item.name }}</td>
                                <td puiTableCell>{{ item.created | date }}</td>
                            </tr>
                        }
                    </tbody>
                    <tfoot puiTableFooter>
                        <tr puiTableRow [borderBottom]="false">
                            <td puiTableCell colspan="full">
                                <pui-table-pagination [showFirstAndLastPageButton]="true">
                                    <pui-table-page-size>Items per page </pui-table-page-size>
                                </pui-table-pagination>
                            </td>
                        </tr>
                    </tfoot>
                </table>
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

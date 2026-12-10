import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { OrderDirection } from '@nexplore/practices-ui';
import { TranslateModule } from '@ngx-translate/core';
import { Meta, moduleMetadata, StoryObj } from '@storybook/angular';
import { map, timer } from 'rxjs';
import { PuiButtonDirective } from '../button/button.directive';
import { PuiSelectableDirective, PuiSelectionDirective } from '../selection/selection.directive';
import {
    PuiTableSelectableDirective,
    PuiTableSelectionCheckboxComponent,
    PuiTableSelectionDirective,
} from '../selection/table-selection.directive';
import { PuiTableBodyDirective } from './body/table-body.directive';
import { PuiTableCaptionDirective } from './caption/table-caption.directive';
import { PuiTableHoverEmphasisDirective } from './cell/hover-emphasis.directive';
import { PuiTableCellDirective } from './cell/table-cell.directive';
import { PuiTableColActionsComponent } from './col-actions/table-col-actions.component';
import {
    PuiTableCellDefDirective,
    PuiTableColumnDefDirective,
    PuiTableFooterCellDefDirective,
    PuiTableHeaderCellDefDirective,
} from './column-def/table-column-def.directive';
import { PuiTableColumnLabelComponent } from './column-label/table-column-label.component';
import { PuiTableViewSourceDirective } from './data-source/table-view-source.directive';
import {
    PuiDataTableCaptionDefDirective,
    PuiDataTableEmptyDefDirective,
    PuiDataTableFooterDirective,
    PuiDataTableLoadingDefDirective,
    PuiDataTablePaginationDirective,
    PuiDataTableRowActionsDefDirective,
    PuiDataTableSelectionCellDefDirective,
    PuiDataTableSelectionHeaderDefDirective,
    PuiDataTableStatusDefDirective,
    PuiDataTableToolbarDirective,
} from './data-table/data-table-slots.directive';
import { PuiDataTableComponent } from './data-table/data-table.component';
import { PuiTableFooterDirective } from './footer/table-footer.directive';
import { PuiTableHeadDirective } from './head/table-head.directive';
import { PuiTableHeaderDirective } from './header/table-header.directive';
import { PuiTablePaginationInfiniteScrollComponent } from './infinite-scroll/table-pagination-infinite-scroll.component';
import { PuiTablePageSizeComponent } from './pagination/table-page-size.component';
import { PuiTablePaginationComponent } from './pagination/table-pagination.component';
import { PuiTableRowActionTriggerDirective } from './row-action/table-row-action-trigger.directive';
import { PuiTableRowActionDirective } from './row-action/table-row-action.directive';
import { PuiTableRowDirective } from './row/table-row.directive';
import { PuiTableSortButtonComponent } from './sort/table-sort.component';
import { PuiTableEmptyComponent } from './state/table-empty.component';
import { PuiTableLoadingComponent } from './state/table-loading.component';
import { PuiTableStatusComponent } from './state/table-status.component';
import { TableViewSource } from './table-view-source';
import { PuiTableDirective } from './table.directive';

type Args = { showOptionsMenu?: boolean };

interface SampleModel {
    id: number;
    name: string;
    created: Date;
}

const sampleData = (count: number): SampleModel[] =>
    Array.from({ length: count }, (_, idx) => ({
        id: idx + 1,
        name: `Eintrag ${idx + 1}`,
        created: new Date(),
    }));

const defaultLoadFn = (count: number) => (params: { skip?: number; take?: number }) => {
    const skip = params.skip ?? 0;
    const take = params.take ?? count;
    return timer(300).pipe(
        map(() => ({
            data: sampleData(count).slice(skip, skip + take),
            total: count,
        })),
    );
};

const meta: Meta<Args> = {
    title: 'PUIBE/table',
    tags: ['autodocs'],
    argTypes: { showOptionsMenu: { type: 'boolean', defaultValue: false } },
    decorators: [
        moduleMetadata({
            imports: [
                DatePipe,
                NgTemplateOutlet,
                TranslateModule,
                PuiTableDirective,
                PuiTableHeaderDirective,
                PuiTableBodyDirective,
                PuiTableFooterDirective,
                PuiTableCaptionDirective,
                PuiTableRowDirective,
                PuiTableHeadDirective,
                PuiTableCellDirective,
                PuiTableHoverEmphasisDirective,
                PuiTableViewSourceDirective,
                PuiTableSortButtonComponent,
                PuiTableColumnLabelComponent,
                PuiTableColumnDefDirective,
                PuiTableHeaderCellDefDirective,
                PuiTableCellDefDirective,
                PuiTableFooterCellDefDirective,
                PuiTableEmptyComponent,
                PuiTableLoadingComponent,
                PuiTableStatusComponent,
                PuiTablePageSizeComponent,
                PuiTablePaginationComponent,
                PuiTablePaginationInfiniteScrollComponent,
                PuiSelectableDirective,
                PuiSelectionDirective,
                PuiTableSelectableDirective,
                PuiTableSelectionDirective,
                PuiTableSelectionCheckboxComponent,
                PuiTableRowActionDirective,
                PuiTableRowActionTriggerDirective,
                PuiTableColActionsComponent,
                PuiDataTableComponent,
                PuiDataTableToolbarDirective,
                PuiDataTablePaginationDirective,
                PuiDataTableFooterDirective,
                PuiDataTableCaptionDefDirective,
                PuiDataTableEmptyDefDirective,
                PuiDataTableLoadingDefDirective,
                PuiDataTableStatusDefDirective,
                PuiDataTableRowActionsDefDirective,
                PuiDataTableSelectionHeaderDefDirective,
                PuiDataTableSelectionCellDefDirective,
                PuiButtonDirective,
            ],
        }),
    ],
    render: () => ({}),
};

export default meta;

type Story = StoryObj<Args>;

export const StaticTable: Story = {
    render: () => ({
        template: `
        <table puiTable>
            <caption puiTableCaption>Static composable table</caption>
            <thead puiTableHeader>
                <tr puiTableRow>
                    <th puiTableHead>H1</th>
                    <th puiTableHead>H2</th>
                    <th puiTableHead>H3</th>
                    <th puiTableHead>H4</th>
                </tr>
            </thead>
            <tbody puiTableBody>
                <tr puiTableRow>
                    <td puiTableCell>A1</td>
                    <td puiTableCell>A2</td>
                    <td puiTableCell>A3</td>
                    <td puiTableCell>A4</td>
                </tr>
                <tr puiTableRow>
                    <td puiTableCell>B1</td>
                    <td puiTableCell>B2</td>
                    <td puiTableCell>B3</td>
                    <td puiTableCell>B4</td>
                </tr>
            </tbody>
        </table>`,
    }),
};

export const DeclarativeColumnDefs: Story = {
    render: () => ({
        props: {
            rows: sampleData(5),
            displayedColumns: ['id', 'name', 'created'],
            toggleCreated(this: { displayedColumns: string[] }) {
                this.displayedColumns = this.displayedColumns.includes('created')
                    ? ['id', 'name']
                    : ['id', 'name', 'created'];
            },
        },
        template: `
        <div class="mb-3">
            <button puiButton size="small" type="button" (click)="toggleCreated()">Toggle Created Column</button>
        </div>
        <table puiTable #table="puiTable" class="w-full">
            <ng-container puiTableColumnDef="id">
                <ng-template puiTableHeaderCellDef>ID</ng-template>
                <ng-template puiTableCellDef let-item>#{{ item.id }}</ng-template>
                <ng-template puiTableFooterCellDef>Total</ng-template>
            </ng-container>
            <ng-container puiTableColumnDef="name" headerClass="w-full">
                <ng-template puiTableHeaderCellDef>Name</ng-template>
                <ng-template puiTableCellDef let-item>{{ item.name }}</ng-template>
                <ng-template puiTableFooterCellDef>{{ rows.length }} entries</ng-template>
            </ng-container>
            <ng-container puiTableColumnDef="created" align="right">
                <ng-template puiTableHeaderCellDef>Created</ng-template>
                <ng-template puiTableCellDef let-item>{{ item.created | date }}</ng-template>
                <ng-template puiTableFooterCellDef></ng-template>
            </ng-container>

            <thead puiTableHeader>
                <tr puiTableRow>
                    @for (col of table.resolveColumns(displayedColumns); track col.name()) {
                        <th puiTableHead [align]="col.align()" [class]="col.headerClass()">
                            @if (col.headerCellDef(); as h) {
                                <ng-container *ngTemplateOutlet="h.template; context: { $implicit: col }" />
                            }
                        </th>
                    }
                </tr>
            </thead>
            <tbody puiTableBody>
                @for (item of rows; track item.id; let i = $index) {
                    <tr puiTableRow>
                        @for (col of table.resolveColumns(displayedColumns); track col.name()) {
                            <td puiTableCell [align]="col.align()" [class]="col.cellClass()">
                                @if (col.cellDef(); as c) {
                                    <ng-container *ngTemplateOutlet="c.template; context: { $implicit: item, index: i, column: col }" />
                                }
                            </td>
                        }
                    </tr>
                }
            </tbody>
            <tfoot puiTableFooter>
                <tr puiTableRow [borderBottom]="false" class="bg-accent">
                    @for (col of table.resolveColumns(displayedColumns); track col.name()) {
                        <td puiTableCell [align]="col.align()">
                            @if (col.footerCellDef(); as f) {
                                <ng-container *ngTemplateOutlet="f.template; context: { $implicit: col }" />
                            }
                        </td>
                    }
                </tr>
            </tfoot>
        </table>`,
    }),
};

export const StandaloneSorting: Story = {
    render: () => ({
        props: {
            sortDir: null as OrderDirection | null,
            rows: sampleData(5),
            get sortedRows() {
                const items = [...this.rows];
                if (this.sortDir === OrderDirection.Asc) {
                    return items.sort((a, b) => a.name.localeCompare(b.name));
                }
                if (this.sortDir === OrderDirection.Desc) {
                    return items.sort((a, b) => b.name.localeCompare(a.name));
                }
                return items;
            },
        },
        template: `
        <table puiTable class="w-full">
            <thead puiTableHeader>
                <tr puiTableRow>
                    <th puiTableHead>ID</th>
                    <th puiTableHead class="w-full">
                        <pui-table-sort [(sortDirection)]="sortDir">Name</pui-table-sort>
                    </th>
                </tr>
            </thead>
            <tbody puiTableBody>
                @for (item of sortedRows; track item.id) {
                    <tr puiTableRow>
                        <td puiTableCell>{{ item.id }}</td>
                        <td puiTableCell>{{ item.name }}</td>
                    </tr>
                }
            </tbody>
        </table>`,
    }),
};

export const EmptyTable: Story = {
    render: () => ({
        props: {
            tableSource: new TableViewSource<SampleModel>({ columns: ['id', 'name', 'created'] }, defaultLoadFn(0)),
        },
        template: `
        <div [puiTableViewSource]="tableSource" #vs="puiTableViewSource">
            <table puiTable class="w-full">
                <thead puiTableHeader>
                    <tr puiTableRow>
                        <th puiTableHead><pui-table-column-label [column]="tableSource.columns.id" /></th>
                        <th puiTableHead class="w-full"><pui-table-sort [column]="tableSource.columns.name" /></th>
                        <th puiTableHead class="min-w-32"><pui-table-sort [column]="tableSource.columns.created" /></th>
                        <th puiTableHead>Actions</th>
                    </tr>
                </thead>
                <tbody puiTableBody>
                    @for (item of vs.items(); track item.id) {
                        <tr puiTableRow>
                            <td puiTableCell>{{ item.id }}</td>
                            <td puiTableCell>{{ item.name }}</td>
                            <td puiTableCell>{{ item.created | date }}</td>
                            <td puiTableCell></td>
                        </tr>
                    }
                    @if (vs.busyAndNoItems()) {
                        <tr puiTableRow>
                            <td puiTableCell [noPadding]="true" colspan="100"><pui-table-loading /></td>
                        </tr>
                    }
                    @if (vs.busy() === false && vs.noItems() === true) {
                        <tr puiTableRow>
                            <td puiTableCell [noPadding]="true" colspan="100">
                                <pui-table-empty message="No Items Found" />
                            </td>
                        </tr>
                    }
                </tbody>
            </table>
            <pui-table-status noItemsMessage="No Items Found" />
        </div>`,
    }),
};

export const TableWithViewSource: Story = {
    render: () => ({
        props: {
            tableSource: new TableViewSource<SampleModel>({ columns: ['id', 'name', 'created'] }, defaultLoadFn(10)),
        },
        template: `
        <div [puiTableViewSource]="tableSource" #vs="puiTableViewSource">
            <table puiTable class="w-full">
                <thead puiTableHeader>
                    <tr puiTableRow>
                        <th puiTableHead><pui-table-column-label [column]="tableSource.columns.id" /></th>
                        <th puiTableHead class="w-full"><pui-table-sort [column]="tableSource.columns.name" /></th>
                        <th puiTableHead align="right" class="min-w-32"><pui-table-sort [column]="tableSource.columns.created" /></th>
                        <th puiTableHead>Actions</th>
                    </tr>
                </thead>
                <tbody puiTableBody>
                    @for (item of vs.items(); track item.id) {
                        <tr puiTableRow>
                            <td puiTableCell>{{ item.id }}</td>
                            <td puiTableCell>{{ item.name }}</td>
                            <td puiTableCell align="right">{{ item.created | date }}</td>
                            <td puiTableCell></td>
                        </tr>
                    }
                    @if (vs.busyAndNoItems()) {
                        <tr puiTableRow>
                            <td puiTableCell [noPadding]="true" colspan="100"><pui-table-loading /></td>
                        </tr>
                    }
                </tbody>
            </table>
            <pui-table-status />
        </div>`,
    }),
};

export const SelectableTable: Story = {
    render: () => ({
        props: {
            tableSource: new TableViewSource<SampleModel>({ columns: ['id', 'name', 'created'] }, defaultLoadFn(10)),
            selectedItem: null as SampleModel | null,
        },
        template: `
        <div [puiTableViewSource]="tableSource" #vs="puiTableViewSource">
            <table puiTable class="w-full" selectionMode="single" [(selectedItem)]="selectedItem">
                <thead puiTableHeader>
                    <tr puiTableRow>
                        <th puiTableHead><pui-table-column-label [column]="tableSource.columns.id" /></th>
                        <th puiTableHead class="w-full"><pui-table-sort [column]="tableSource.columns.name" /></th>
                        <th puiTableHead class="min-w-32"><pui-table-sort [column]="tableSource.columns.created" /></th>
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
            </table>
            <div puiTableFooter>
                <h3>Selected: {{ selectedItem?.name ?? 'None' }}</h3>
            </div>
        </div>`,
    }),
};

export const TableMultiSelect: Story = {
    render: () => ({
        props: {
            tableSource: new TableViewSource<SampleModel>({ columns: ['id', 'name', 'created'] }, defaultLoadFn(10)),
            selectedItems: [] as SampleModel[],
        },
        template: `
        <div [puiTableViewSource]="tableSource" #vs="puiTableViewSource">
            <table puiTable class="w-full" selectionMode="multi" selectionComparisonKey="id" [(selectedItems)]="selectedItems">
                <thead puiTableHeader>
                    <tr puiTableRow>
                        <th puiTableHead [noPadding]="true"><pui-table-selection-checkbox /></th>
                        <th puiTableHead><pui-table-column-label [column]="tableSource.columns.id" /></th>
                        <th puiTableHead class="w-full"><pui-table-sort [column]="tableSource.columns.name" /></th>
                        <th puiTableHead class="min-w-32"><pui-table-sort [column]="tableSource.columns.created" /></th>
                    </tr>
                </thead>
                <tbody puiTableBody>
                    @for (item of vs.items(); track item.id) {
                        <tr puiTableRow [selectable]="item">
                            <td puiTableCell [noPadding]="true"><pui-table-selection-checkbox /></td>
                            <td puiTableCell>{{ item.id }}</td>
                            <td puiTableCell>{{ item.name }}</td>
                            <td puiTableCell>{{ item.created | date }}</td>
                        </tr>
                    }
                </tbody>
            </table>
            <div puiTableFooter>
                <h3>{{ selectedItems?.length ?? 0 }} items selected</h3>
            </div>
        </div>`,
    }),
};

export const SingleSelectWithCheckboxTable: Story = {
    render: () => ({
        props: {
            tableSource: new TableViewSource<SampleModel>({ columns: ['id', 'name', 'created'] }, defaultLoadFn(10)),
            selectedItem: null as SampleModel | null,
        },
        template: `
        <div [puiTableViewSource]="tableSource" #vs="puiTableViewSource">
            <table puiTable class="w-full" selectionMode="single" selectionComparisonKey="id" [(selectedItem)]="selectedItem">
                <thead puiTableHeader>
                    <tr puiTableRow>
                        <th puiTableHead [noPadding]="true"></th>
                        <th puiTableHead><pui-table-column-label [column]="tableSource.columns.id" /></th>
                        <th puiTableHead class="w-full"><pui-table-sort [column]="tableSource.columns.name" /></th>
                        <th puiTableHead class="min-w-32"><pui-table-sort [column]="tableSource.columns.created" /></th>
                    </tr>
                </thead>
                <tbody puiTableBody>
                    @for (item of vs.items(); track item.id) {
                        <tr puiTableRow [selectable]="item">
                            <td puiTableCell [noPadding]="true"><pui-table-selection-checkbox /></td>
                            <td puiTableCell>{{ item.id }}</td>
                            <td puiTableCell>{{ item.name }}</td>
                            <td puiTableCell>{{ item.created | date }}</td>
                        </tr>
                    }
                </tbody>
            </table>
            <div puiTableFooter>
                <h3>Selected: {{ selectedItem?.name ?? 'None' }}</h3>
            </div>
        </div>`,
    }),
};

export const SingleSelectWithCheckboxClickableRowTable: Story = {
    render: () => ({
        props: {
            tableSource: new TableViewSource<SampleModel>({ columns: ['id', 'name', 'created'] }, defaultLoadFn(10)),
            selectedItem: null as SampleModel | null,
        },
        template: `
        <div [puiTableViewSource]="tableSource" #vs="puiTableViewSource">
            <table puiTable class="w-full" selectionMode="single" selectionComparisonKey="id" [useClickableRows]="true" [(selectedItem)]="selectedItem">
                <thead puiTableHeader>
                    <tr puiTableRow>
                        <th puiTableHead [noPadding]="true"></th>
                        <th puiTableHead><pui-table-column-label [column]="tableSource.columns.id" /></th>
                        <th puiTableHead class="w-full"><pui-table-sort [column]="tableSource.columns.name" /></th>
                        <th puiTableHead class="min-w-32"><pui-table-sort [column]="tableSource.columns.created" /></th>
                    </tr>
                </thead>
                <tbody puiTableBody>
                    @for (item of vs.items(); track item.id) {
                        <tr puiTableRow [selectable]="item">
                            <td puiTableCell [noPadding]="true"><pui-table-selection-checkbox /></td>
                            <td puiTableCell>{{ item.id }}</td>
                            <td puiTableCell>{{ item.name }}</td>
                            <td puiTableCell>{{ item.created | date }}</td>
                        </tr>
                    }
                </tbody>
            </table>
            <div puiTableFooter>
                <h3>Selected: {{ selectedItem?.name ?? 'None' }}</h3>
            </div>
        </div>`,
    }),
};

export const TableWithPaging: Story = {
    render: () => ({
        props: {
            tableSource: new TableViewSource<SampleModel>({ columns: ['id', 'name', 'created'] }, defaultLoadFn(200)),
        },
        template: `
        <div [puiTableViewSource]="tableSource" #vs="puiTableViewSource">
            <table puiTable class="w-full">
                <thead puiTableHeader>
                    <tr puiTableRow>
                        <th puiTableHead><pui-table-column-label [column]="tableSource.columns.id" /></th>
                        <th puiTableHead class="w-full"><pui-table-sort [column]="tableSource.columns.name" /></th>
                        <th puiTableHead class="min-w-32"><pui-table-sort [column]="tableSource.columns.created" /></th>
                    </tr>
                </thead>
                <tbody puiTableBody>
                    @for (item of vs.items(); track item.id) {
                        <tr puiTableRow>
                            <td puiTableCell>{{ item.id }}</td>
                            <td puiTableCell>{{ item.name }}</td>
                            <td puiTableCell>{{ item.created | date }}</td>
                        </tr>
                    }
                </tbody>
            </table>
            <div puiTableFooter>
                <pui-table-pagination [showFirstAndLastPageButton]="true">
                    <pui-table-page-size>Items per page </pui-table-page-size>
                </pui-table-pagination>
            </div>
            <pui-table-status />
        </div>`,
    }),
};

export const TableWithInfiniteScroll: Story = {
    render: () => ({
        props: {
            tableSource: new TableViewSource<SampleModel>({ columns: ['id', 'name', 'created'] }, defaultLoadFn(72)),
        },
        template: `
        <div [puiTableViewSource]="tableSource" #vs="puiTableViewSource">
            <table puiTable class="w-full">
                <thead puiTableHeader>
                    <tr puiTableRow>
                        <th puiTableHead><pui-table-column-label [column]="tableSource.columns.id" /></th>
                        <th puiTableHead class="w-full"><pui-table-sort [column]="tableSource.columns.name" /></th>
                        <th puiTableHead class="min-w-32"><pui-table-sort [column]="tableSource.columns.created" /></th>
                    </tr>
                </thead>
                <tbody puiTableBody>
                    @for (item of vs.items(); track item.id) {
                        <tr puiTableRow>
                            <td puiTableCell>{{ item.id }}</td>
                            <td puiTableCell [hoverEmphasis]="true">{{ item.name }}</td>
                            <td puiTableCell>{{ item.created | date }}</td>
                        </tr>
                    }
                </tbody>
            </table>
            <div puiTableFooter>
                <pui-table-pagination-infinite-scroll [pageSize]="30"></pui-table-pagination-infinite-scroll>
            </div>
        </div>`,
    }),
};

export const TableWithColActions: Story = {
    args: {
        showOptionsMenu: false,
    },
    render: (args) => ({
        props: {
            ...args,
            tableSource: new TableViewSource<SampleModel>({ columns: ['id', 'name', 'created'] }, defaultLoadFn(10)),
            onActionClick: (act: string, id: number) => console.log('clicked col action', act, id),
        },
        template: `
        <div [puiTableViewSource]="tableSource" #vs="puiTableViewSource">
            <table puiTable class="w-full">
                <thead puiTableHeader>
                    <tr puiTableRow>
                        <th puiTableHead><pui-table-column-label [column]="tableSource.columns.id" /></th>
                        <th puiTableHead class="w-full"><pui-table-sort [column]="tableSource.columns.name" /></th>
                        <th puiTableHead class="min-w-32"><pui-table-sort [column]="tableSource.columns.created" /></th>
                        <th puiTableHead>Actions</th>
                    </tr>
                </thead>
                <tbody puiTableBody>
                    @for (item of vs.items(); track item.id) {
                        <tr puiTableRow puiTableRowActionTrigger>
                            <td puiTableCell>
                                <a puiTableRowAction href="https://example.com" target="_blank">{{ item.id }}</a>
                            </td>
                            <td puiTableCell>{{ item.name }}</td>
                            <td puiTableCell>{{ item.created | date }}</td>
                            <td puiTableCell>
                                <pui-table-col-actions [showOptionsMenu]="showOptionsMenu ?? false">
                                    <button puiButton variant="secondary" size="small" type="button" title="Accept" aria-label="Accept" (click)="onActionClick('accept', item.id)">✓</button>
                                    <button puiButton variant="danger" size="small" type="button" title="Delete" aria-label="Delete" (click)="onActionClick('delete', item.id)">x</button>
                                </pui-table-col-actions>
                            </td>
                        </tr>
                    }
                </tbody>
            </table>
        </div>`,
    }),
};

export const CustomBorderAndFooterRowTable: Story = {
    render: () => ({
        template: `
        <table puiTable class="w-full">
            <thead puiTableHeader>
                <tr puiTableRow>
                    <th puiTableHead>T1</th>
                    <th puiTableHead>T2</th>
                    <th puiTableHead align="right">T3</th>
                </tr>
            </thead>
            <tbody puiTableBody>
                <tr puiTableRow [borderBottom]="false">
                    <td puiTableCell>A1</td>
                    <td puiTableCell>A2</td>
                    <td puiTableCell align="right">A3</td>
                </tr>
                <tr puiTableRow [borderTop]="true">
                    <td puiTableCell colspan="2">B1 + B2 (colspan 2)</td>
                    <td puiTableCell align="right">B3</td>
                </tr>
            </tbody>
            <tfoot puiTableFooter>
                <tr puiTableRow [borderBottom]="false" class="bg-accent">
                    <td puiTableCell>Total</td>
                    <td puiTableCell>Summary</td>
                    <td puiTableCell align="right">100</td>
                </tr>
            </tfoot>
        </table>`,
    }),
};

export const StaticTableGridLayout: Story = {
    render: () => ({
        template: `
        <table puiTable [useGridLayout]="true" class="w-full">
            <thead puiTableHeader>
                <tr puiTableRow>
                    <th puiTableHead size="64px">H1</th>
                    <th puiTableHead size="1fr">H2</th>
                    <th puiTableHead size="1fr">H3</th>
                    <th puiTableHead size="4rem" align="right">H4</th>
                </tr>
            </thead>
            <tbody puiTableBody>
                <tr puiTableRow>
                    <td puiTableCell>A1</td>
                    <td puiTableCell>A2</td>
                    <td puiTableCell>A3</td>
                    <td puiTableCell align="right">A4</td>
                </tr>
                <tr puiTableRow>
                    <td puiTableCell>B1</td>
                    <td puiTableCell [colspan]="2">B2 + B3 (colspan 2)</td>
                    <td puiTableCell align="right">B4</td>
                </tr>
            </tbody>
        </table>`,
    }),
};

export const TableWithGridLayoutAndStickyHeaderAndFooter: Story = {
    render: () => ({
        props: {
            tableSource: new TableViewSource<SampleModel>({ columns: ['id', 'name', 'created'] }, defaultLoadFn(200)),
        },
        template: `
        <div [puiTableViewSource]="tableSource" #vs="puiTableViewSource" class="h-[400px] overflow-auto">
            <table puiTable [useGridLayout]="true" [useStickyHeader]="true" [useStickyFooter]="true" class="min-h-full w-full">
                <thead puiTableHeader>
                    <tr puiTableRow>
                        <th puiTableHead size="auto"><pui-table-column-label [column]="tableSource.columns.id" /></th>
                        <th puiTableHead size="1fr"><pui-table-sort [column]="tableSource.columns.name" /></th>
                        <th puiTableHead size="minmax(8rem, auto)"><pui-table-sort [column]="tableSource.columns.created" /></th>
                    </tr>
                </thead>
                <tbody puiTableBody>
                    @for (item of vs.items(); track item.id) {
                        <tr puiTableRow>
                            <td puiTableCell>{{ item.id }}</td>
                            <td puiTableCell>{{ item.name }}</td>
                            <td puiTableCell>{{ item.created | date }}</td>
                        </tr>
                    }
                </tbody>
                <tfoot puiTableFooter>
                    <tr puiTableRow [borderBottom]="false">
                        <td puiTableCell colspan="full">
                            <pui-table-pagination>
                                <pui-table-page-size>Items per page </pui-table-page-size>
                            </pui-table-pagination>
                        </td>
                    </tr>
                </tfoot>
            </table>
        </div>`,
    }),
};

export const SameTableThreeWays: Story = {
    render: () => {
        const makeSource = () =>
            new TableViewSource<SampleModel>(
                {
                    columns: {
                        id: { sortable: false },
                        name: { sortable: true },
                        created: { sortable: true },
                    },
                },
                defaultLoadFn(25),
                { orderings: [{ field: 'name', direction: OrderDirection.Asc }] },
            );
        return {
            props: {
                rawSource: makeSource(),
                dataTableSource: makeSource(),
                gridSource: makeSource(),
                trackById: (_i: number, item: SampleModel) => item.id,
            },
            template: `
            <div class="grid grid-cols-1 gap-8 xl:grid-cols-3">
                <section class="flex flex-col gap-3">
                    <h3 class="text-base font-medium">1. Raw directives</h3>
                    <div [puiTableViewSource]="rawSource" #vs="puiTableViewSource">
                        <table puiTable class="w-full" selectionMode="multi">
                            <thead puiTableHeader>
                                <tr puiTableRow>
                                    <th puiTableHead [noPadding]="true"><pui-table-selection-checkbox /></th>
                                    <th puiTableHead><pui-table-column-label [column]="rawSource.columns.id" /></th>
                                    <th puiTableHead><pui-table-sort [column]="rawSource.columns.name" /></th>
                                    <th puiTableHead><pui-table-sort [column]="rawSource.columns.created" /></th>
                                </tr>
                            </thead>
                            <tbody puiTableBody>
                                @for (item of vs.items(); track item.id) {
                                    <tr puiTableRow [selectable]="item">
                                        <td puiTableCell [noPadding]="true"><pui-table-selection-checkbox /></td>
                                        <td puiTableCell>{{ item.id }}</td>
                                        <td puiTableCell>{{ item.name }}</td>
                                        <td puiTableCell>{{ item.created | date }}</td>
                                    </tr>
                                }
                                @if (vs.busyAndNoItems()) {
                                    <tr puiTableRow [borderBottom]="false">
                                        <td puiTableCell [noPadding]="true" colspan="full"><pui-table-loading /></td>
                                    </tr>
                                }
                                @if (vs.busy() === false && vs.noItems() === true) {
                                    <tr puiTableRow [borderBottom]="false">
                                        <td puiTableCell [noPadding]="true" colspan="full"><pui-table-empty /></td>
                                    </tr>
                                }
                            </tbody>
                        </table>
                        <div puiTableFooter>
                            <pui-table-pagination [pageSize]="5">
                                <pui-table-page-size />
                            </pui-table-pagination>
                        </div>
                        <pui-table-status />
                    </div>
                </section>

                <section class="flex flex-col gap-3">
                    <h3 class="text-base font-medium">2. pui-data-table (table)</h3>
                    <pui-data-table
                        [tableViewSource]="dataTableSource"
                        [trackBy]="trackById"
                        selectable="multi"
                        [paginate]="true"
                        [pageSize]="5"
                    >
                        <ng-container puiTableColumnDef="id" />
                        <ng-container puiTableColumnDef="name" />
                        <ng-container puiTableColumnDef="created">
                            <ng-template puiTableCellDef let-item>{{ item.created | date }}</ng-template>
                        </ng-container>
                    </pui-data-table>
                </section>

                <section class="flex flex-col gap-3">
                    <h3 class="text-base font-medium">3. pui-data-table (layout="grid")</h3>
                    <div class="max-h-96 overflow-auto">
                        <pui-data-table
                            [tableViewSource]="gridSource"
                            [trackBy]="trackById"
                            layout="grid"
                            [stickyHeader]="true"
                            [stickyFooter]="true"
                            selectable="multi"
                            [paginate]="true"
                            [pageSize]="10"
                        >
                            <ng-container puiTableColumnDef="id" size="auto" />
                            <ng-container puiTableColumnDef="name" size="1fr" />
                            <ng-container puiTableColumnDef="created" size="minmax(7rem, auto)">
                                <ng-template puiTableCellDef let-item>{{ item.created | date }}</ng-template>
                            </ng-container>
                        </pui-data-table>
                    </div>
                </section>
            </div>`,
        };
    },
};

export const DataTableWithSlotOverrides: Story = {
    render: () => ({
        props: {
            items: sampleData(5),
            trackById: (_i: number, item: SampleModel) => item.id,
        },
        template: `
        <pui-data-table
            [data]="items"
            [trackBy]="trackById"
            [sortable]="true"
            selectable="single"
            actionsLabel="Actions"
        >
            <div puiDataTableToolbar class="flex items-center justify-between">
                <span class="text-sm text-foreground-muted">Showing {{ items.length }} entries</span>
                <button puiButton size="small" type="button">Add entry</button>
            </div>

            <ng-template puiDataTableCaption>Custom caption slot</ng-template>

            <ng-container puiTableColumnDef="id" label="ID" [sortable]="false" size="4rem">
                <ng-template puiTableFooterCellDef>Total</ng-template>
            </ng-container>
            <ng-container puiTableColumnDef="name" label="Name">
                <ng-template puiTableFooterCellDef>{{ items.length }} rows</ng-template>
            </ng-container>
            <ng-container puiTableColumnDef="created" label="Created" align="right">
                <ng-template puiTableCellDef let-item>{{ item.created | date }}</ng-template>
            </ng-container>

            <ng-template puiDataTableRowActions let-item>
                <button puiButton size="small" variant="default" type="button">Edit #{{ item.id }}</button>
            </ng-template>
        </pui-data-table>`,
    }),
};

import { DialogModule } from '@angular/cdk/dialog';
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { form, FormField, FormRoot } from '@angular/forms/signals';
import { IListResult, tableViewSource } from '@nexplore/practices-ng-list-view-source';
import { DestroyService } from '@nexplore/practices-ui';
import {
    PuiFormFieldComponent,
    PuiIconEnumerationComponent,
    PuiInputDirective,
    PuiLabelDirective,
    PuiModalService,
    PuiSelectDirective,
    PuiTableBodyDirective,
    PuiTableCellDirective,
    PuiTableDirective,
    PuiTableEmptyComponent,
    PuiTableFooterDirective,
    PuiTableHeadDirective,
    PuiTableHeaderDirective,
    PuiTableLoadingComponent,
    PuiTablePageSizeComponent,
    PuiTablePaginationComponent,
    PuiTableRowActionDirective,
    PuiTableRowActionTriggerDirective,
    PuiTableRowDirective,
    PuiTableSortButtonComponent,
    PuiTableStatusComponent,
    PuiTableViewSourceDirective,
} from '@nexplore/practices-ui-tailwind';
import { tableSampleLoadFn } from '../tables.component';
import { AppTableDetailModalComponent } from './detail-modal.component';

export enum SampleType {
    Type1 = 'type1',
    Type2 = 'type2',
    Type3 = 'type3',
}

export interface SampleListEntry {
    id: string;
    type: SampleType;
    name: string;
    active: boolean;
}

interface SampleListFilter {
    name?: string | null;
    active?: boolean | null;
    type?: string | null;
}

@Component({
    selector: 'pui-table-example',
    standalone: true,
    imports: [
        CommonModule,
        FormRoot,
        FormField,
        PuiFormFieldComponent,
        PuiLabelDirective,
        PuiInputDirective,
        PuiSelectDirective,
        PuiTableDirective,
        PuiTableHeaderDirective,
        PuiTableBodyDirective,
        PuiTableFooterDirective,
        PuiTableHeadDirective,
        PuiTableRowDirective,
        PuiTableCellDirective,
        PuiTableViewSourceDirective,
        PuiTableSortButtonComponent,
        PuiTableEmptyComponent,
        PuiTableLoadingComponent,
        PuiTableStatusComponent,
        PuiTablePaginationComponent,
        PuiTablePageSizeComponent,
        PuiTableRowActionDirective,
        PuiTableRowActionTriggerDirective,
        PuiIconEnumerationComponent,
        DialogModule,
    ],
    templateUrl: './table-example.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [DestroyService],
})
export class TableExampleComponent {
    private readonly _modalService = inject(PuiModalService);

    // Native selects hold the value strings of their options, the filter maps them
    protected readonly filterForm = form(signal({ name: '', active: '', type: '' }));

    private readonly _filter = computed<SampleListFilter>(() => {
        const { name, active, type } = this.filterForm().value();
        return { name: name || null, active: active === '' ? null : active === 'true', type: type || null };
    });

    protected readonly activeOnlyFilterItems = [
        { label: 'All', value: '' },
        { label: 'Active', value: 'true' },
        { label: 'Inactive', value: 'false' },
    ];
    protected readonly sampleTypes = [SampleType.Type1, SampleType.Type2, SampleType.Type3];
    protected readonly sampleTypeFilterItems = [
        { label: 'All types', value: '' },

        { label: 'Type 1', value: SampleType.Type1 },
        { label: 'Type 2', value: SampleType.Type2 },
        { label: 'Type 3', value: SampleType.Type3 },
    ];
    protected readonly itemSource = tableViewSource
        .withType<SampleListEntry>()
        .withConfig<SampleListFilter, IListResult<SampleListEntry>>({
            columns: ['type', 'name', 'active'],
            loadFn: (params) =>
                tableSampleLoadFn<SampleListEntry>(params, 250, (i) => ({
                    id: i.toString(),
                    type: this.sampleTypes[Math.floor(Math.random() * this.sampleTypes.length)],
                    name: 'Item ' + i,
                    active: Math.random() > 0.3,
                })),
            orderBy: 'name',
        });

    constructor() {
        effect(() => {
            const filter = this._filter();
            untracked(() => this.itemSource.filter(filter));
        });
    }

    protected openModal(item: SampleListEntry): void {
        this._modalService.open(AppTableDetailModalComponent, {
            data: item,
        });
    }
}

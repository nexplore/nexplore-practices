import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';

import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot } from '@angular/forms/signals';
import {
    PuiButtonDirective,
    PuiFormFieldComponent,
    PuiIconEnumerationComponent,
    PuiInputDirective,
    PuiLabelDirective,
    PuiModalComponent,
    PuiModalContentDirective,
    PuiModalFooterActionDirective,
    PuiModalSubtitleDirective,
    PuiModalTitleDirective,
    PuiSelectDirective,
} from '@nexplore/practices-ui-tailwind';
import { SampleListEntry, SampleType } from '../table-data';

@Component({
    standalone: true,
    selector: 'app-table-detail-modal',
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: 'detail-modal.component.html',
    imports: [
        PuiModalComponent,
        PuiModalContentDirective,
        PuiModalTitleDirective,
        PuiModalSubtitleDirective,
        PuiModalFooterActionDirective,
        PuiButtonDirective,
        PuiIconEnumerationComponent,
        FormRoot,
        FormField,
        PuiFormFieldComponent,
        PuiLabelDirective,
        PuiInputDirective,
        PuiSelectDirective,
    ],
})
export class AppTableDetailModalComponent {
    dialogRef = inject(DialogRef);
    data = inject<SampleListEntry>(DIALOG_DATA);

    // Native selects hold the value strings of their options
    readonly detailForm = form(
        signal({ name: this.data.name, type: this.data.type as string, active: String(this.data.active) })
    );

    readonly activeItems = [
        { label: 'Active', value: 'true' },
        { label: 'Inactive', value: 'false' },
    ];

    readonly typeItems = [
        { label: 'Type 1', value: SampleType.Type1 },
        { label: 'Type 2', value: SampleType.Type2 },
        { label: 'Type 3', value: SampleType.Type3 },
    ];
}

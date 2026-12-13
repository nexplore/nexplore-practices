import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { ActivatedRoute } from '@angular/router';
import { SelectionGuide } from './selection-guide';
import { BulkReviewDemo } from './bulk-review-demo';
import { features } from './features';
import { PuiInpageSearchComponent } from '@nexplore/practices-ui-tailwind/portal';
import {
    PuiCalendarComponent,
    PuiCheckboxComponent,
    PuiCheckboxGroupComponent,
    PuiComboboxComponent,
    PuiComboboxOptionDirective,
    PuiDateInputDirective,
    PuiFileInputDirective,
    PuiFormFieldComponent,
    PuiInputDirective,
    PuiLabelDirective,
    PuiMonthInputDirective,
    PuiNoticeDirective,
    PuiRadioButtonComponent,
    PuiRadioButtonGroupComponent,
    PuiReadonlyLabelValueComponent,
    PuiSelectDirective,
    PuiSelectOptionComponent,
    PuiYearInputDirective,
    PuiSegmentedControlComponent,
    PuiToggleGroupComponent,
    PuiSelectableListComponent,
} from '@nexplore/practices-ui-tailwind';

@Component({
    selector: 'app-controls-demo',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        FormField,
        PuiCalendarComponent,
        PuiCheckboxComponent,
        PuiCheckboxGroupComponent,
        PuiComboboxComponent,
        PuiComboboxOptionDirective,
        PuiDateInputDirective,
        PuiFileInputDirective,
        PuiFormFieldComponent,
        PuiInputDirective,
        PuiLabelDirective,
        PuiMonthInputDirective,
        PuiNoticeDirective,
        PuiRadioButtonComponent,
        PuiRadioButtonGroupComponent,
        PuiReadonlyLabelValueComponent,
        PuiSelectDirective,
        PuiSelectOptionComponent,
        PuiYearInputDirective,
        PuiInpageSearchComponent,
        PuiSegmentedControlComponent,
        PuiToggleGroupComponent,
        PuiSelectableListComponent,
        SelectionGuide,
        BulkReviewDemo,
    ],
    host: { class: 'grid min-w-0 max-w-xl gap-stack-gap' },
    template: `
        @switch (path) {
            @case ('bulk-review') {
                <app-bulk-review-demo />
            }
            @case ('choosing-a-control') {
                <app-selection-guide />
            }
            @case ('segmented-control') {
                <pui-segmented-control label="Period" [options]="periods" [formField]="fields.period" />
            }
            @case ('toggle-group') {
                <pui-toggle-group label="Collections" [options]="collections" [formField]="fields.filters" />
            }
            @case ('inline-selectable-list')
            @case ('bulk-selection') {
                <pui-selectable-list
                    label="Examples"
                    [options]="preview() ? sampleEntries : entries"
                    [filterable]="path === 'bulk-selection'"
                    [bulk]="path === 'bulk-selection'"
                    [formField]="fields.examples"
                />
            }
            @case ('calendar') {
                <pui-calendar [formField]="fields.day" />
            }
            @case ('in-page-search') {
                <pui-inpage-search [formField]="fields.search" />
                @for (city of cities; track city.name) {
                    @if (city.name.toLowerCase().includes(fields.search().value().toLowerCase())) {
                        <p>{{ city.name }}</p>
                    }
                }
            }
            @case ('checkbox-group') {
                <pui-checkbox-group legend="Notifications" [displayInline]="false">
                    <pui-checkbox label="Email" [formField]="fields.email" />
                    <pui-checkbox label="Text message" [formField]="fields.sms" />
                </pui-checkbox-group>
            }
            @case ('radio-button-group') {
                <pui-radio-button-group legend="Frequency" [formField]="fields.frequency" [displayInline]="false">
                    <pui-radio-button label="Daily" value="daily" />
                    <pui-radio-button label="Weekly" value="weekly" />
                </pui-radio-button-group>
            }
            @case ('read-only-label-and-value') {
                <pui-readonly-label-value label="City">Bern</pui-readonly-label-value>
            }
            @case ('combobox')
            @case ('select-option')
            @case ('multiselect-combobox') {
                <pui-form-field>
                    <label puiLabel>{{ multi ? 'Cities' : 'City' }}</label>
                    <pui-combobox
                        [items]="cities"
                        bindLabel="name"
                        bindValue="name"
                        [multiple]="multi"
                        [formField]="multi ? fields.places : fields.city"
                        [placeholder]="multi ? 'Choose one or more cities' : 'Choose a city'"
                    >
                        <ng-template puiComboboxOption let-item>
                            <pui-select-option [item]="item" bindLabel="name" bindMetadata="canton" />
                        </ng-template>
                    </pui-combobox>
                </pui-form-field>
            }
            @case ('select') {
                <pui-form-field
                    ><label puiLabel>City</label>
                    <select puiInput [formField]="fields.city">
                        <option value="">Choose a city</option>
                        @for (city of cities; track city.name) {
                            <option [value]="city.name">{{ city.name }}</option>
                        }
                    </select>
                </pui-form-field>
            }
            @case ('date-input') {
                <pui-form-field
                    ><label puiLabel>Departure</label><input puiInput type="date" [formField]="fields.day"
                /></pui-form-field>
            }
            @case ('month-input') {
                <pui-form-field
                    ><label puiLabel>Month</label><input puiInput type="month" [formField]="fields.month"
                /></pui-form-field>
            }
            @case ('year-input') {
                <pui-form-field
                    ><label puiLabel>Year</label><input puiInput type="year" [formField]="fields.year"
                /></pui-form-field>
            }
            @case ('file-input') {
                <pui-form-field
                    ><label puiLabel>Attachment</label><input puiInput type="file" [formField]="fields.file"
                /></pui-form-field>
            }
            @case ('number-input') {
                <pui-form-field
                    ><label puiLabel>Guests</label><input puiInput type="number" [formField]="fields.guests"
                /></pui-form-field>
            }
            @case ('text-area') {
                <pui-form-field
                    ><label puiLabel>Message</label><textarea puiInput rows="4" [formField]="fields.text"></textarea>
                </pui-form-field>
            }
            @case ('text-input')
            @case ('form-field') {
                <pui-form-field
                    ><label puiLabel>Display name</label><input puiInput type="text" [formField]="fields.text" />
                    <p puiNotice>This name appears on your profile.</p>
                </pui-form-field>
            }
        }
    `,
})
export class ControlsDemo {
    readonly periods = ['Day', 'Week', 'Month'].map((label) => ({ id: label, label }));
    readonly collections = ['Mobile', 'Desktop', 'Data'].map((label) => ({ id: label, label }));
    readonly entries = features
        .filter((item) => this.collections.some((option) => option.id === item.group))
        .map((item) => ({ id: item.route, label: item.name, description: item.group }));
    readonly preview = input<string>();
    readonly sampleEntries = this.entries.filter((entry) => entry.description === 'Data').slice(-3);
    private readonly _route = inject(ActivatedRoute);
    get path() {
        return this.preview() ?? this._route.snapshot.routeConfig?.path;
    }
    get multi() {
        return this.path === 'multiselect-combobox';
    }
    readonly cities = [
        { name: 'Bern', canton: 'BE' },
        { name: 'Thun', canton: 'BE' },
        { name: 'Zürich', canton: 'ZH' },
        { name: 'Lausanne', canton: 'VD' },
    ];
    readonly fields = form(
        signal<{
            period: string;
            filters: string[];
            examples: string[];
            text: string;
            search: string;
            city: string | null;
            places: string[];
            email: boolean;
            sms: boolean;
            frequency: string;
            guests: number | null;
            day: Date | null;
            month: Date | null;
            year: number | null;
            file: File | null;
        }>({
            period: 'Week',
            filters: ['Mobile', 'Data'],
            examples: ['/timeline'],
            text: '',
            search: '',
            city: '',
            places: [],
            email: true,
            sms: false,
            frequency: 'daily',
            guests: 1,
            day: null,
            month: null,
            year: 2026,
            file: null,
        }),
    );
}

import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
import { IQueryParamsWithFilter } from '@nexplore/practices-ui';
import {
    FormConfig,
    providePuiFormConfig,
    PuiButtonDirective,
    PuiCheckboxComponent,
    PuiCheckboxGroupComponent,
    PuiComboboxComponent,
    PuiDateInputDirective,
    PuiFileInputDirective,
    PuiFormFieldComponent,
    PuiInputDirective,
    PuiLabelDirective,
    PuiRadioButtonComponent,
    PuiRadioButtonGroupComponent,
    SelectViewSource,
} from '@nexplore/practices-ui-tailwind';
import { map, timer } from 'rxjs';
import { validateChoice } from '../validators';

interface IItem {
    id: number;
    name: string;
}

const items = [
    { id: 1, name: 'Pizza' },
    { id: 2, name: 'Hamburger' },
    { id: 3, name: 'Chicken Nuggets' },
    { id: 4, name: 'Bratwurst' },
    { id: 5, name: 'Raclette' },
];

function defaultLoadFn(params: IQueryParamsWithFilter<IItem>) {
    const filteredItems = [...items].filter(
        (i) =>
            !params.filter.name ||
            i.name.includes(params.filter.name) ||
            i.name.toLowerCase().includes(params.filter.name)
    );
    return timer(1000).pipe(map((_) => ({ data: filteredItems, total: filteredItems.length })));
}

const formConfig: FormConfig = {
    hideInvalidIfUntouched: true,
    useSearchIconIfSelectSearchable: false,
};

@Component({
    selector: 'app-form-with-hide-invalid',
    templateUrl: './form-with-hide-invalid.component.html',
    imports: [
        FormRoot,
        FormField,
        PuiButtonDirective,
        PuiFormFieldComponent,
        PuiLabelDirective,
        PuiInputDirective,
        PuiDateInputDirective,
        PuiFileInputDirective,
        PuiComboboxComponent,
        PuiCheckboxComponent,
        PuiCheckboxGroupComponent,
        PuiRadioButtonGroupComponent,
        PuiRadioButtonComponent,
    ],
    providers: [providePuiFormConfig(formConfig)],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormWithHideInvalidComponent {
    foods = items;
    foodSource = new SelectViewSource<IItem>({ label: 'name', value: 'id' }, defaultLoadFn);

    readonly mainForm = form(
        signal({
            // Fields
            requiredText: '',
            requiredNumber: null as number | null,
            requiredDate: null as Date | null,
            requiredCombobox: null as number | null,
            requiredAsyncCombobox: null as number | null,
            requiredInputWithInitialValue: 'Hello World',
            asyncValidator: '',
            requiredFileInput: null as File | null,
            // Checkboxes
            requiredCheckbox: false,
            // Radio buttons
            requiredRadioButtonGroup: null as string | null,
        }),
        (path) => {
            required(path.requiredText);
            required(path.requiredNumber);
            required(path.requiredDate);
            required(path.requiredCombobox);
            required(path.requiredAsyncCombobox);
            required(path.requiredInputWithInitialValue);
            validateChoice(path.asyncValidator, 'bob', 'notBob');
            required(path.requiredFileInput);
            required(path.requiredCheckbox);
            required(path.requiredRadioButtonGroup);
        }
    );

    readonly cbForm = form(
        signal({ checkbox1: false, checkbox2: false, checkbox3: false, requiredCheckbox4: false, checkbox5: false }),
        (path) => {
            required(path.requiredCheckbox4);
        }
    );

    /** Shows the validation messages of all fields, like a submit would. */
    fakeSubmit() {
        this.mainForm().markAsTouched();
    }
}

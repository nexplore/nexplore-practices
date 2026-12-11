import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { disabled, form, FormField, FormRoot, min, readonly, required, submit, validate } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { command } from '@nexplore/practices-ng-commands';
import { PuiReadonlyDirective } from '@nexplore/practices-ng-forms';
import { IQueryParamsWithFilter, TitleService } from '@nexplore/practices-ui';
import {
    PuiButtonDirective,
    PuiCheckboxComponent,
    PuiCheckboxGroupComponent,
    PuiComboboxComponent,
    PuiComboboxOptionDirective,
    PuiDateInputDirective,
    PuiFileInputDirective,
    PuiFormDirective,
    PuiFormFieldComponent,
    PuiInputDirective,
    PuiLabelDirective,
    PuiMonthInputDirective,
    PuiNoticeDirective,
    PuiRadioButtonComponent,
    PuiRadioButtonGroupComponent,
    PuiSelectOptionComponent,
    PuiYearInputDirective,
    SelectViewSource,
} from '@nexplore/practices-ui-tailwind';
import { PuiInpageSearchComponent } from '@nexplore/practices-ui-tailwind/portal';
import { BehaviorSubject, debounceTime, firstValueFrom, map, timer } from 'rxjs';
import { validateBob } from '../validators';

interface IItem {
    id: number;
    name: string;
    category: string;
}

const items: IItem[] = [
    { id: 1, name: 'Pizza Margarita', category: 'Vegetarisch' },
    { id: 2, name: 'Hamburger', category: 'Fleisch' },
    { id: 3, name: 'Chicken Nuggets', category: 'Fleisch' },
    { id: 4, name: 'Bratwurst', category: 'Fleisch' },
    { id: 5, name: 'Raclette', category: 'Vegetarisch' },
];

function defaultLoadFn(params: IQueryParamsWithFilter<IItem>) {
    const filteredItems = [...items].filter(
        (i) =>
            !params.filter.name ||
            i.name.includes(params.filter.name) ||
            i.name.toLowerCase().includes(params.filter.name),
    );
    return timer(1000).pipe(map((_) => ({ data: filteredItems, total: filteredItems.length })));
}

interface MainFormModel {
    svnumber: string;
    basicText: string;
    basicTextWithNotice: string;
    basicNumber: number | null;
    basicDate: Date | null;
    birthDate: Date | null;
    monthDate: Date | null;
    year: number | null;
    basicCombobox: number[];
    requiredCombobox: number | null;
    asyncCombobox: number | null;
    nonSearchableCombobox: number | null;
    requiredText: string;
    requiredNumber: number | null;
    inputWithPlaceholder: string;
    inputWithHiddenOptionalLabel: string;
    requiredInputWithInitialValue: string;
    validatorWithParameter: number | null;
    asyncValidator: string;
    disabled: string;
    basicTextWithCustomId: string;
    basic1: boolean;
    basic2: boolean;
    basic3: boolean;
    basic4: boolean;
    basic5: boolean;
    radio: string | null;
    file: File | null;
    requiredFile: File | null;
}

const initialModel: MainFormModel = {
    svnumber: '',
    basicText: '',
    basicTextWithNotice: '',
    basicNumber: null,
    basicDate: null,
    birthDate: null,
    monthDate: null,
    year: null,
    basicCombobox: [],
    requiredCombobox: null,
    asyncCombobox: null,
    nonSearchableCombobox: null,
    requiredText: '',
    requiredNumber: null,
    inputWithPlaceholder: '',
    inputWithHiddenOptionalLabel: '',
    requiredInputWithInitialValue: 'Hello World',
    validatorWithParameter: null,
    asyncValidator: '',
    disabled: 'Lol',
    basicTextWithCustomId: '',
    basic1: false,
    basic2: false,
    basic3: false,
    basic4: false,
    basic5: false,
    radio: null,
    file: null,
    requiredFile: null,
};

@Component({
    selector: 'app-form-elements',
    templateUrl: './form-elements.component.html',
    imports: [
        AsyncPipe,
        FormRoot,
        FormField,
        PuiFormDirective,
        PuiReadonlyDirective,
        PuiButtonDirective,
        PuiFormFieldComponent,
        PuiLabelDirective,
        PuiNoticeDirective,
        PuiInputDirective,
        PuiDateInputDirective,
        PuiMonthInputDirective,
        PuiYearInputDirective,
        PuiFileInputDirective,
        PuiCheckboxComponent,
        PuiCheckboxGroupComponent,
        PuiRadioButtonGroupComponent,
        PuiRadioButtonComponent,
        PuiComboboxComponent,
        PuiComboboxOptionDirective,
        PuiSelectOptionComponent,
        PuiInpageSearchComponent,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormElementsComponent implements OnInit {
    private readonly _titleService = inject(TitleService);
    private readonly _router = inject(Router);

    foods = items;
    foodSource = new SelectViewSource<IItem>({ label: 'name', value: 'id' }, defaultLoadFn);
    readonly readonly = signal(false);

    readonly model = signal<MainFormModel>(initialModel);

    readonly mainForm = form(this.model, (path) => {
        // Read-only fields are not validated, so the readonly display does not block saving
        readonly(path, () => this.readonly());
        validate(path.svnumber, ({ value }) => svNumberError(value()));
        required(path.requiredCombobox);
        required(path.requiredText);
        required(path.requiredNumber);
        required(path.requiredInputWithInitialValue);
        min(path.validatorWithParameter, 4);
        validateBob(path.asyncValidator, { allowEmpty: true });
        disabled(path.disabled);
        required(path.requiredFile);
    });

    /** Not part of the form: a control bound with `[(value)]`. */
    readonly favouriteFood = signal<unknown>(null);

    searchPendingSubject = new BehaviorSubject(false);
    // debounceTime: the spinner only shows for searches that take a while
    searchPending$ = this.searchPendingSubject.pipe(debounceTime(100));

    // eslint-disable-next-line @typescript-eslint/member-ordering
    readonly saveCommand = command.action(async (params?: { navigateBackToList: boolean }) => {
        // submit() marks all fields as touched and only runs the action while the form is valid
        await submit(this.mainForm, async () => {
            await firstValueFrom(timer(3000));
            // Keeps the saved values, but marks the form as pristine and untouched
            this.mainForm().reset();
            if (params?.navigateBackToList) {
                await this._router.navigate(['/']);
            }
            return undefined;
        });
    });

    ngOnInit() {
        this._titleService.setBreadcrumbTitle('A very sleek breadcrumb title');
        this._titleService.setTitle("LOL, I've overridden the page title with a ridiculously long one.", {
            localize: false,
        });
    }

    search() {
        this.searchPendingSubject.next(true);

        // do some async work here, if done set pending to false
        timer(500).subscribe(() => this.searchPendingSubject.next(false));
    }

    toggleReadonly() {
        this.readonly.update((readonly) => !readonly);
    }

    logFormFields() {
        console.log(this.mainForm().value());
    }

    svNrFormatter(input: string): string {
        // check if correct dot was entered.
        if (/^\d{3}\.$/m.test(input) || /^\d{3}\.\d{4}\.$/m.test(input) || /^\d{3}\.\d{4}\.\d{4}\.$/m.test(input)) {
            return input;
        }

        // Format value automatically.
        const pattern = 'xxx.xxxx.xxxx.xx';
        const inputNumbersOnly = input.replace(/\D+/g, '');
        let pos = 0;
        let newValue = '';
        pattern.split('.').forEach((subpattern) => {
            if (pos + subpattern.length < inputNumbersOnly.length) {
                newValue = newValue + inputNumbersOnly.substring(pos, pos + subpattern.length) + '.';
                pos += subpattern.length;
            } else if (pos < inputNumbersOnly.length) {
                newValue = newValue + inputNumbersOnly.substring(pos);
                pos = inputNumbersOnly.length;
            }
        });

        return newValue.substring(0, pattern.length);
    }
}

/** Validates a Swiss social security number (e.g. 756.1234.5678.97). */
function svNumberError(value: string) {
    if (!value) return undefined;

    const numbersOnly = value.replace(/\./g, '');
    if (numbersOnly.length !== 13) return { kind: 'svNumberMustHave13Digits' };

    // verify checksum
    const lastDigit = Number(numbersOnly.substring(numbersOnly.length - 1));
    const digits = numbersOnly
        .substring(0, numbersOnly.length - 1)
        .split('')
        .reverse();

    let sum = 0;
    for (let i = 0; i < digits.length; i++) {
        sum += i % 2 === 0 ? Number(digits[i]) * 3 : Number(digits[i]);
    }

    return (10 - (sum % 10)) % 10 === lastDigit ? undefined : { kind: 'svNumberIsNotValid' };
}

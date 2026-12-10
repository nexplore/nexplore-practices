import { AsyncPipe } from '@angular/common';
import { FormField } from '@angular/forms/signals';
import { PuiReadonlyDirective } from '@nexplore/practices-ng-forms';
import { IQueryParamsWithFilter } from '@nexplore/practices-ui';
import { Meta, moduleMetadata, StoryObj } from '@storybook/angular';
import { BehaviorSubject, concat, debounceTime, map, of, Subject, switchMap, tap, timer } from 'rxjs';
import { PuiStoryFieldComponent } from '../../stories/util';
import { PuiFormFieldComponent } from '../form-field/form-field.component';
import { PuiLabelDirective } from '../form-field/label.directive';
import { providePuiFormConfig } from '../form/form.config';
import { PuiSelectOptionComponent } from './select-option.component';
import { SelectViewSource } from './select-view-source';
import { PuiComboboxOptionDirective } from '../combobox/combobox-option.directive';
import { PuiComboboxComponent } from '../combobox/combobox.component';
import { PuiSelectDirective } from './select.directive';

type Args = {
    label: string;
    value: number | null;
    loading: boolean;
    placeholder: string;
    multiple: boolean;
    searchable?: boolean;
    userSearchIconIfSearchable: boolean;
    required?: boolean;
    disabled?: boolean;
    clearable?: boolean;
    asyncValidator?: boolean;
    itemSource?: SelectViewSource<Item>;
    items?: Item[] | unknown[];
};

interface Item {
    id?: number;
    name?: string;
    category?: string;
}

const items = [
    { id: 1, name: 'Pizza', category: 'Fast Food' },
    { id: 2, name: 'Hamburger', category: 'Fast Food' },
    { id: 3, name: 'Chicken Nuggets', category: 'Fast Food' },
    { id: 4, name: 'Bratwurst', category: 'Swiss' },
    { id: 5, name: 'Raclette', category: 'Swiss' },
    { id: 6, name: 'Fondue', category: 'Swiss' },
    { id: 7, name: 'Sushi', category: 'Asian Food\nJapan' },
    { id: 8, name: 'Dim Sum', category: 'Asian Food' },
    { id: 9, name: 'Noodle Soup', category: 'Asian Food' },
];

function defaultLoadFn(params: IQueryParamsWithFilter<Item>) {
    const filteredItems = [...items].filter(
        (i) =>
            !params.filter.name ||
            i.name.includes(params.filter.name) ||
            i.name.toLowerCase().includes(params.filter.name),
    );
    return timer(1000).pipe(map((_) => ({ data: filteredItems, total: filteredItems.length })));
}

const meta: Meta<Args> = {
    title: 'PUIBE/select',
    // pui-combobox; the native select is shown in the story NativeSelect
    component: PuiFormFieldComponent,
    tags: ['autodocs'],
    argTypes: {
        label: { type: 'string' },
        loading: { type: 'boolean', defaultValue: false },
        placeholder: { type: 'string' },
        searchable: { type: 'boolean', defaultValue: true },
        userSearchIconIfSearchable: { type: 'boolean', defaultValue: false },
        multiple: { type: 'boolean', defaultValue: false },
        required: { type: 'boolean', defaultValue: false },
        disabled: { type: 'boolean', defaultValue: false },
        asyncValidator: { type: 'boolean', defaultValue: false },
        clearable: { type: 'boolean', defaultValue: true },
    },
    decorators: [
        moduleMetadata({
            imports: [
                PuiFormFieldComponent,
                PuiSelectOptionComponent,
                PuiSelectDirective,
                PuiComboboxComponent,
                PuiComboboxOptionDirective,
                PuiLabelDirective,
                AsyncPipe,
                PuiReadonlyDirective,
                PuiStoryFieldComponent,
                FormField,
            ],
        }),
    ],
    render: (args) => ({
        props: {
            ...args,
            items: args.items ?? items,
            fieldConfig: {
                value: args.value,
                required: args.required,
                disabled: args.disabled,
                asyncValidator: args.asyncValidator,
            },
        },
        template: `
        <pui-story-field [config]="fieldConfig"><ng-template let-field>
        <pui-form-field class="w-1/2">
            <label puiLabel>{{label}}</label>
            <pui-combobox
                puiInput
                [items]="items"
                bindLabel="name"
                bindValue="id"
                [placeholder]="placeholder"
                ${args.itemSource ? '[puiSelectViewSource]="itemSource"' : ''}
                ${args.clearable !== undefined ? '[clearable]="clearable"' : ''}
                ${args.searchable !== undefined ? '[searchable]="searchable"' : ''}
                ${args.userSearchIconIfSearchable ? '[useSearchIconIfSearchable]="userSearchIconIfSearchable"' : ''}
                [multiple]="multiple"
                [loading]="loading"
                [formField]="field"
            ></pui-combobox>
        </pui-form-field>
        </ng-template></pui-story-field>`,
    }),
};

export default meta;

type Story = StoryObj<Args>;

export const Default: Story = {
    args: { label: 'Default' },
};

export const WithInitialValue: Story = {
    args: { label: 'Basic Select with initial value', value: 2 },
};

export const WithInitialNullValue: Story = {
    args: { label: 'Basic Select with initial NULL', items: [{ name: 'None', id: null }, ...items], value: null },
};

export const RequiredSelect: Story = {
    args: { label: 'Required Select', required: true },
};

export const NonClearableSelect: Story = {
    args: { label: 'Non clearable Select', required: true, clearable: false },
};

export const DisabledSelect: Story = {
    args: { label: 'Disabled Select', disabled: true },
};

export const AsyncValidator: Story = {
    args: { label: 'Async Validator Select', asyncValidator: true },
};

export const NonSearchableSelect: Story = {
    args: { label: 'NonSearchable Select', searchable: false },
};

export const WithMetadataSelect: Story = {
    render: (_) => ({
        props: {
            items: items,
            fieldConfig: { value: null },
        },
        template: `
        <pui-story-field [config]="fieldConfig"><ng-template let-field>
        <pui-form-field class="w-1/2">
            <label puiLabel>With Metadata Select</label>
            <pui-combobox
                puiInput
                [items]="items"
                bindLabel="name"
                bindValue="id"
                [searchable]="true"
                placeholder="With Metadata Select"
                [formField]="field"
            >
            <ng-template puiComboboxOption let-item>
                <pui-select-option [item]="item" bindMetadata="category" bindLabel="name"></pui-select-option>
            </ng-template>
            </pui-combobox>
        </pui-form-field>
        </ng-template></pui-story-field>`,
    }),
};

export const MultiSelect: Story = {
    args: { label: 'Multi Select', multiple: true },
};

export const MultiSelectRequired: Story = {
    args: { label: 'Multi Select Required', multiple: true, required: true },
};

export const MultiSelectDisabled: Story = {
    args: { label: 'Multi Select Disabled', multiple: true, disabled: true },
};

export const SelectWithViewSource: Story = {
    args: { label: 'Select with ViewSource', itemSource: new SelectViewSource<Item>({}, defaultLoadFn) },
};

export const NonSearchableWithViewSource: Story = {
    args: {
        label: 'NonSearchable Select with ViewSource',
        searchable: false,
        itemSource: new SelectViewSource<Item>({}, defaultLoadFn),
    },
};

export const MultiSelectWithViewSource: Story = {
    args: {
        label: 'Multi Select with ViewSource',
        multiple: true,
        itemSource: new SelectViewSource<Item>({}, defaultLoadFn),
    },
};

export const SelectWithViewSourceConfig: Story = {
    args: {
        label: 'Select with ViewSource',
        itemSource: new SelectViewSource<Item>({ label: 'name', value: 'id' }, defaultLoadFn),
    },
};

export const NonSearchableSelectWithViewSourceConfig: Story = {
    args: {
        label: 'NonSearchable Select with ViewSource',
        itemSource: new SelectViewSource<Item>({ label: 'name', value: 'id', searchable: false }, defaultLoadFn),
    },
};

export const LocalSearchSelectWithViewSource: Story = {
    args: {
        label: 'Local Search Select with ViewSource',
        itemSource: new SelectViewSource<Item>({ label: 'name', value: 'id', localSearch: true }, defaultLoadFn),
    },
};

export const SelectWithViewSourceInitialValue: Story = {
    args: {
        label: 'Select with ViewSource',
        itemSource: new SelectViewSource<Item>({ label: 'name', value: 'id' }, defaultLoadFn),
        value: 2,
    },
};

export const SelectWithViewSourceRequired: Story = {
    args: {
        label: 'Select with ViewSource',
        itemSource: new SelectViewSource<Item>({ label: 'name', value: 'id' }, defaultLoadFn),
        required: true,
    },
};

export const Grouped: Story = {
    render: (_) => ({
        props: {
            itemSource: new SelectViewSource<Item>({ label: 'name', value: 'id' }, defaultLoadFn),
            fieldConfig: { value: null },
        },
        template: `
        <pui-story-field [config]="fieldConfig"><ng-template let-field>
        <pui-form-field class="w-1/2">
            <label puiLabel>Select with ViewSource</label>
            <pui-combobox
                puiInput
                [puiSelectViewSource]="itemSource"
                groupBy="category"
                placeholder="Select with ViewSource"
                [formField]="field"
            ></pui-combobox>
        </pui-form-field>
        </ng-template></pui-story-field>`,
    }),
};

const itemSearchInputSubject = new Subject<string>();
const busySubject = new BehaviorSubject<boolean>(false);
export const AsyncWithoutViewSource: Story = {
    render: (_) => ({
        props: {
            fieldConfig: { value: null },
            itemSearchInputSubject: itemSearchInputSubject,
            busySubject: busySubject,
            asyncItems$: concat(
                of([]),
                itemSearchInputSubject.pipe(
                    debounceTime(300),
                    tap(() => busySubject.next(true)),
                    switchMap((term) =>
                        defaultLoadFn({ filter: { name: term } } as any).pipe(
                            tap(() => busySubject.next(false)),
                            map((res) => res.data),
                        ),
                    ),
                ),
            ),
        },
        template: `
        <pui-story-field [config]="fieldConfig"><ng-template let-field>
        <pui-form-field class="w-1/2">
            <label puiLabel>Select with ViewSource</label>
            <pui-combobox
                puiInput
                [items]="asyncItems$ | async"
                [filterLocally]="false"
                (searchTextChange)="itemSearchInputSubject.next($event)"
                [loading]="busySubject | async"
                bindLabel="name"
                bindValue="id"
                placeholder="Select with ViewSource"
                [formField]="field"
            ></pui-combobox>
        </pui-form-field>
        </ng-template></pui-story-field>`,
    }),
};

export const LoadingSpinner: Story = {
    args: { label: 'Loading Spinner', loading: true },
};

export const WithCustomPlaceholder: Story = {
    args: { label: 'With Custom Placeholder', placeholder: 'Search ...' },
};

export const WithDefaultPlaceholder: Story = {
    args: { label: 'With Default Placeholder' },
};

export const UseSearchIcon: Story = {
    args: { label: 'Use Search Icon', userSearchIconIfSearchable: true },
};

export const UseSearchIconDefineInConfig: Story = {
    args: { label: 'Use Search Icon In Config' },
    decorators: [
        moduleMetadata({
            providers: [
                providePuiFormConfig({
                    hideInvalidIfUntouched: false,
                    useSearchIconIfSelectSearchable: true,
                }),
            ],
        }),
    ],
};

export const ReadonlyWithValue: Story = {
    render: (_) => ({
        props: {
            items: items,
            fieldConfig: { value: 2 },
        },
        template: `
        <pui-story-field [config]="fieldConfig"><ng-template let-field>
        <pui-form-field class="w-1/2" [puiReadonly]="true">
            <label puiLabel>Readonly with value</label>
            <pui-combobox
                puiInput
                [items]="items"
                bindLabel="name"
                bindValue="id"
                [formField]="field"
            ></pui-combobox>
        </pui-form-field>
        </ng-template></pui-story-field>`,
    }),
};

export const ReadonlyNoValue: Story = {
    render: (_) => ({
        props: {
            items: items,
            fieldConfig: { value: undefined },
        },
        template: `
        <pui-story-field [config]="fieldConfig"><ng-template let-field>
        <pui-form-field class="w-1/2" [puiReadonly]="true">
            <label puiLabel>Readonly with no value</label>
            <pui-combobox
                puiInput
                [items]="items"
                bindLabel="name"
                bindValue="id"
                [formField]="field"
            ></pui-combobox>
        </pui-form-field>
        </ng-template></pui-story-field>`,
    }),
};
export const ReadonlyMultiSelect: Story = {
    render: (_) => ({
        props: {
            items: items,
            fieldConfig: { value: [1, 2, 3] },
        },
        template: `
        <pui-story-field [config]="fieldConfig"><ng-template let-field>
        <pui-form-field class="w-1/2" [puiReadonly]="true" >
            <label puiLabel>Readonly multi Select</label>
            <pui-combobox
                puiInput
                [items]="items"
                bindLabel="name"
                bindValue="id"
                [multiple]="true"
                [formField]="field"
            ></pui-combobox>
        </pui-form-field>
        </ng-template></pui-story-field>`,
    }),
};

export const SelectWithViewSourceReadonly: Story = {
    render: (_) => ({
        props: {
            itemSource: new SelectViewSource<Item>({}, defaultLoadFn),
            fieldConfig: { value: 1 },
        },
        template: `
        <pui-story-field [config]="fieldConfig"><ng-template let-field>
        <pui-form-field class="w-1/2" [puiReadonly]="true">
            <label puiLabel>Select with ViewSource</label>
            <pui-combobox
                puiInput
                [puiSelectViewSource]="itemSource"
                bindLabel="name"
                bindValue="id"
                placeholder="Select with ViewSource"
                [formField]="field"
            ></pui-combobox>
        </pui-form-field>
        </ng-template></pui-story-field>`,
    }),
};

export const NativeSelect: Story = {
    render: (_) => ({
        props: {
            items: items,
            // A native select holds the value string of the selected option
            fieldConfig: { value: '', required: true },
        },
        template: `
        <pui-story-field [config]="fieldConfig"><ng-template let-field>
        <pui-form-field class="w-1/2">
            <label puiLabel>Native select (appearance: base-select)</label>
            <select puiInput [formField]="field">
                <option value=""></option>
                @for (item of items; track item.id) {
                    <option [value]="item.id">{{ item.name }}</option>
                }
            </select>
        </pui-form-field>
        </ng-template></pui-story-field>`,
    }),
};

export const NativeSelectWithGroups: Story = {
    render: (_) => ({
        props: {
            groups: [
                { label: 'Fast Food', items: items.filter((i) => i.category === 'Fast Food') },
                { label: 'Swiss', items: items.filter((i) => i.category === 'Swiss') },
            ],
            fieldConfig: { value: '4' },
        },
        template: `
        <pui-story-field [config]="fieldConfig"><ng-template let-field>
        <pui-form-field class="w-1/2">
            <label puiLabel>Native select with option groups</label>
            <select puiInput [formField]="field">
                @for (group of groups; track group.label) {
                    <optgroup [label]="group.label">
                        @for (item of group.items; track item.id) {
                            <option [value]="item.id">{{ item.name }}</option>
                        }
                    </optgroup>
                }
            </select>
        </pui-form-field>
        </ng-template></pui-story-field>`,
    }),
};

import { FormField } from '@angular/forms/signals';
import { PuiReadonlyDirective } from '@nexplore/practices-ng-forms';
import { Meta, moduleMetadata, StoryObj } from '@storybook/angular';
import { PuiStoryFieldComponent } from '../../stories/util';
import { PuiLabelDirective } from '../form-field/label.directive';
import { PuiNoticeDirective } from '../form-field/notice.directive';
import { PuiInputDirective } from '../input/input.directive';
import { PuiFormFieldComponent } from './../form-field/form-field.component';
import { PuiFileInputDirective } from './file-input.directive';

type Args = {
    label: string;
    labelAlwaysVisible: boolean;
    placeholder: string;
    value: string;
    required?: boolean;
    asyncValidator?: boolean;
    disabled?: boolean;
    readonly?: boolean;
    notice: string;
};

const meta: Meta<Args> = {
    title: 'PUIBE/file-input',
    component: PuiFormFieldComponent,
    tags: ['autodocs'],
    argTypes: {
        label: { type: 'string' },
        labelAlwaysVisible: { type: 'boolean', defaultValue: false },
        placeholder: { type: 'string' },
        value: {
            type: { name: 'enum', value: ['hallo.pdf', null] },
            defaultValue: null,
        },
        required: { type: 'boolean', defaultValue: false },
        asyncValidator: { type: 'boolean', defaultValue: false },
        disabled: { type: 'boolean', defaultValue: false },
        readonly: { type: 'boolean', defaultValue: false },
        notice: { type: 'string' },
    },
    decorators: [
        moduleMetadata({
            imports: [
                PuiFormFieldComponent,
                PuiNoticeDirective,
                PuiInputDirective,
                PuiFileInputDirective,
                PuiLabelDirective,
                PuiReadonlyDirective,
                PuiStoryFieldComponent,
                FormField,
            ],
        }),
    ],
    render: (args) => ({
        props: {
            ...args,
            fieldConfig: {
                value: args.value ? new File([], args.value) : null,
                required: args.required,
                disabled: args.disabled,
                asyncValidator: args.asyncValidator,
            },
        },
        template: `
        <pui-story-field [config]="fieldConfig"><ng-template let-field>
        <pui-form-field class="w-1/2" [puiReadonly]="readonly">
            ${args.label ? '<label puiLabel alwaysVisible="{{labelAlwaysVisible}}">{{label}}</label>' : ''}
            <input puiInput type="file"
                   [formField]="field"
                   [placeholder]="placeholder"/>
            ${args.notice ? '<p puiNotice>{{notice}}</p>' : ''}
        </pui-form-field>
        </ng-template></pui-story-field>`,
    }),
};

export default meta;

type Story = StoryObj<Args>;

export const Default: Story = {
    args: { label: 'Default' },
};

export const WithNoticeInput: Story = {
    args: { label: 'With Notice Input', notice: 'Only Pdf' },
};

export const WithCustomPlaceholder: Story = {
    args: { label: 'With Custom Placeholder', placeholder: 'I am unique' },
};

export const RequiredInput: Story = {
    args: { label: 'Required Input', required: true },
};

export const DisabledInput: Story = {
    args: { label: 'Disabled Input', disabled: true },
};

export const ReadonlyInput: Story = {
    args: { label: 'Readonly Input', readonly: true, value: 'hallo.pdf' },
};

export const AsyncValidatorInput: Story = {
    args: { label: 'Async Validator Input', asyncValidator: true },
};

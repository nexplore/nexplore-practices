import { FormControl, FormGroup, Validators } from '@angular/forms';
import type { Meta, StoryObj } from '@storybook/angular';
import { moduleMetadata } from '@storybook/angular';
import { PuibeReadonlyDirective } from '../../index';
import { randomAsyncValidator } from '../../stories/util';
import { PuibeCalendarFlyoutComponent } from '../date-input/calendar/calendar-flyout.component';
import { PuibeDateInputDirective } from '../date-input/date-input.directive';
import { PuibeLabelDirective } from '../form-field/label.directive';
import { PuibeNoticeDirective } from '../form-field/notice.directive';
import { PuibeFormFieldComponent } from './../form-field/form-field.component';
import { PuibeInputDirective } from './input.directive';

type Args = {
    value?: string | number;
    labelText?: string;
    required?: boolean;
    disabled?: boolean;
    notice?: string;
    placeholder?: string;
    inputType?: 'text' | 'number' | 'date' | 'textarea' | 'file';
    asyncValidator?: boolean;
    labelAlwaysVisible?: boolean;
    labelHideOptional?: boolean;
    useValueFormatter?: boolean;
    readonly?: boolean;
    useSmallTextForReadonlyLabel?: boolean;
    readonlyEmptyValuePlaceholder?: string;
    autosize?: boolean;
    minRows?: number;
    maxRows?: number;
};

const SVNrFormatter = (input: string): string => {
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
};

const meta: Meta<Args> = {
    title: 'PUIBE/input',
    component: PuibeFormFieldComponent,
    tags: ['autodocs'],
    argTypes: {
        value: { type: 'string' },
        labelText: { type: 'string' },
        required: { type: 'boolean', defaultValue: false },
        disabled: { type: 'boolean', defaultValue: false },
        notice: { type: 'string' },
        placeholder: { type: 'string' },
        inputType: { type: { name: 'enum', value: ['text', 'number', 'date'] }, defaultValue: 'text' },
        asyncValidator: { type: 'boolean', defaultValue: false },
        labelAlwaysVisible: { type: 'boolean', defaultValue: false },
        labelHideOptional: { type: 'boolean', defaultValue: false },
        useValueFormatter: { type: 'boolean', defaultValue: false },
        readonly: { type: 'boolean', defaultValue: false },
        useSmallTextForReadonlyLabel: { type: 'boolean', defaultValue: false },
        readonlyEmptyValuePlaceholder: { type: 'string' },
        autosize: { type: 'boolean', defaultValue: false },
        minRows: { type: 'number' },
        maxRows: { type: 'number' },
    },
    decorators: [
        moduleMetadata({
            imports: [
                PuibeFormFieldComponent,
                PuibeInputDirective,
                PuibeLabelDirective,
                PuibeNoticeDirective,
                PuibeReadonlyDirective,

                PuibeDateInputDirective,
                PuibeCalendarFlyoutComponent,
            ],
        }),
    ],
    render: (args) => {
        const input = `
            <puibe-form-field [hideOptional]="${args.labelHideOptional}" 
                ${
                    args.readonlyEmptyValuePlaceholder
                        ? `[readonlyEmptyValuePlaceholder]="readonlyEmptyValuePlaceholder"`
                        : ''
                }
                [useSmallTextForReadonlyLabel]="useSmallTextForReadonlyLabel" [puibeReadonly]="readonly" class="w-1/2" [formGroup]="formGroup">
                <label puibeLabel [alwaysVisible]="${args.labelAlwaysVisible}">${args.labelText}</label>
                <input puibeInput type="${args.inputType}" 
                    ${args.placeholder ? `[placeholder]="placeholder"` : ''}
                    formControlName="value" 
                    [valueFormatter]="valueFormatter" />
                ${args.notice ? '<p puibeNotice>{{notice}}</p>' : ''}
            </puibe-form-field>`;

        const textarea = `
            <puibe-form-field [hideOptional]="${args.labelHideOptional}" 
                ${
                    args.readonlyEmptyValuePlaceholder
                        ? `[readonlyEmptyValuePlaceholder]="readonlyEmptyValuePlaceholder"`
                        : ''
                }
                [useSmallTextForReadonlyLabel]="useSmallTextForReadonlyLabel" [puibeReadonly]="readonly" class="w-1/2" [formGroup]="formGroup">
                <label puibeLabel [alwaysVisible]="${args.labelAlwaysVisible}">${args.labelText}</label>
                <textarea puibeInput
                    ${args.autosize ? 'puibeAutosize [minRows]="minRows" [maxRows]="maxRows"' : ''}
                    ${args.placeholder ? `[placeholder]="placeholder"` : ''}
                    formControlName="value">
                </textarea>
                ${args.notice ? '<p puibeNotice>{{notice}}</p>' : ''}
            </puibe-form-field>`;

        return {
            props: {
                ...args,
                formGroup: new FormGroup({
                    value: new FormControl(
                        { value: args.value, disabled: args.disabled },
                        args.required ? [Validators.required] : [],
                        args.asyncValidator ? [randomAsyncValidator] : []
                    ),
                }),
                valueFormatter: args.useValueFormatter ? SVNrFormatter : undefined,
            },
            template: args.inputType === 'textarea' ? textarea : input,
        };
    },
};

export default meta;

type Story = StoryObj<Args>;

export const TextInput: Story = {
    args: {
        labelText: 'Basic Text-Input',
        required: false,
        inputType: 'text',
    },
};
export const TextInputWithDifferentPlaceholder: Story = {
    args: {
        labelText: 'Basic Text-Input',
        placeholder: 'With different placeholder',
        required: false,
        inputType: 'text',
    },
};

export const TextInputWithNoPlaceholder: Story = {
    args: {
        labelText: 'Basic Text-Input',

        placeholder: null,
        required: false,
        inputType: 'text',
    },
};
export const TextInputWithNotice: Story = {
    args: {
        labelText: 'Basic Text-Input',
        required: false,
        notice: 'Hinweis-Text zu diesem Input',
        inputType: 'text',
    },
};

export const TextInputWithVisibleLabel: Story = {
    args: {
        labelText: 'Basic Text-Input',
        required: false,
        inputType: 'text',
        labelAlwaysVisible: true,
    },
};

export const TextInputWithVisibleLabelAndDifferentPlaceholder: Story = {
    args: {
        labelText: 'Basic Text-Input',
        placeholder: 'Different placheolder',
        required: false,
        inputType: 'text',
        labelAlwaysVisible: true,
    },
};

export const TextInputWithHiddenOptional: Story = {
    args: {
        labelText: 'Basic Text-Input',
        required: false,
        inputType: 'text',
        labelHideOptional: true,
    },
};

export const TextInputWithSVNrFormatter: Story = {
    args: {
        labelText: 'SV Nr',
        required: false,
        inputType: 'text',
        labelHideOptional: true,
        useValueFormatter: true,
    },
};

export const RequiredInput: Story = {
    args: {
        value: null,
        labelText: 'Required Input',
        required: true,
        inputType: 'number',
    },
};

export const NumberInput: Story = {
    args: {
        value: 3,
        labelText: 'Basic Number-Input',
        required: false,
        inputType: 'number',
    },
};

export const DateInput: Story = {
    args: {
        labelText: 'Basic Date-Input',
        required: false,
        inputType: 'date',
    },
};

export const DisabledInput: Story = {
    args: {
        value: null,
        labelText: 'Disabled Input',
        disabled: true,
    },
};

export const ReadonlyInput: Story = {
    args: {
        value: null,
        labelText: 'Disabled Input',
        readonly: true,
    },
};

export const ReadonlyInputWithValue: Story = {
    args: {
        value: 'Etwas Text',
        labelText: 'Readonly Input',
        readonly: true,
    },
};

export const AsyncValidator: Story = {
    args: {
        value: null,
        labelText: 'Async Validated Input',
        asyncValidator: true,
    },
};

export const ReadonlyInputWithCustomEmptyPlaceholder: Story = {
    args: {
        labelText: 'Custom No Entry Value Input',
        inputType: 'number',
        readonly: true,
        readonlyEmptyValuePlaceholder: 'Custom Value',
    },
};

export const Textarea: Story = {
    args: {
        labelText: 'Basic Text-Area',
        required: false,
        inputType: 'textarea',
    },
};

export const TextareaWithVisibleLabel: Story = {
    args: {
        labelText: 'Basic Text-Area',
        required: false,
        inputType: 'textarea',
        labelAlwaysVisible: true,
    },
};

export const TextareaWithHiddenOptional: Story = {
    args: {
        labelText: 'Basic Text-Area',
        required: false,
        inputType: 'textarea',
        labelHideOptional: true,
    },
};

export const RequiredTextarea: Story = {
    args: {
        labelText: 'Basic Text-Area',
        required: true,
        inputType: 'textarea',
    },
};

export const DisabledTextarea: Story = {
    args: {
        labelText: 'Basic Text-Area',
        disabled: true,
        value: 'Hello World',
        inputType: 'textarea',
    },
};

export const ReadonlyTextarea: Story = {
    args: {
        labelText: 'Basic Text-Area',
        disabled: true,
        value: 'Hello World',
        inputType: 'textarea',
        readonly: true,
    },
};

export const ReadonlyTextareaWithCustomEmptyPlaceholder: Story = {
    args: {
        labelText: 'Custom Readonly No Entry Value Text-Area',
        inputType: 'textarea',
        readonly: true,
        readonlyEmptyValuePlaceholder: 'Custom Value',
    },
};

const MULTILINE_VALUE =
    'Erste Zeile\nZweite Zeile\nDritte Zeile, die etwas länger ist, damit sie bei schmalen Feldern umbricht und die Höhe mitwächst.';

export const AutosizeTextarea: Story = {
    name: 'Textarea - autosize',
    args: {
        labelText: 'Text-Area mit Autosize',
        value: MULTILINE_VALUE,
        inputType: 'textarea',
        autosize: true,
    },
};

export const AutosizeTextareaWithMinAndMaxRows: Story = {
    name: 'Textarea - autosize with minRows / maxRows',
    args: {
        labelText: 'Text-Area mit Autosize (minRows 3, maxRows 6)',
        value: 'Kurzer Text',
        inputType: 'textarea',
        autosize: true,
        minRows: 3,
        maxRows: 6,
    },
};

// More lines than maxRows: the textarea stops at three rows plus padding and scrolls. As in any scrolling textarea, the
// next line shows in the bottom padding.
export const AutosizeTextareaAboveMaxRows: Story = {
    name: 'Textarea - autosize above maxRows',
    args: {
        labelText: 'Text-Area mit Autosize (maxRows 3)',
        value: 'Zeile 1\nZeile 2\nZeile 3\nZeile 4\nZeile 5\nZeile 6',
        inputType: 'textarea',
        autosize: true,
        maxRows: 3,
    },
};

export const ReadonlyAutosizeTextarea: Story = {
    name: 'Textarea - autosize readonly',
    args: {
        labelText: 'Text-Area mit Autosize',
        value: MULTILINE_VALUE,
        inputType: 'textarea',
        autosize: true,
        readonly: true,
    },
};

const LONG_LABEL = 'Lorem ipsum dolor sit amet, consetetur sadipscing elitr, sed diam nonumy eirmod tempor invidunt ut';
const VERY_LONG_LABEL =
    'Lorem ipsum dolor sit amet, consetetur sadipscing elitr, sed diam nonumy eirmod tempor invidunt ut labore et dolore magna aliquyam erat, sed diam voluptua. At vero eos et accusam et';

export const LongLabelTextInput: Story = {
    name: 'Long label - text input (filled)',
    args: {
        value: 'Ein bereits eingegebener Wert',
        labelText: LONG_LABEL,
        inputType: 'text',
    },
};

export const LongLabelTextInputEmpty: Story = {
    name: 'Long label - text input (empty / placeholder)',
    args: {
        labelText: LONG_LABEL,
        inputType: 'text',
    },
};

export const LongLabelAlwaysVisible: Story = {
    name: 'Long label - always visible',
    args: {
        labelText: VERY_LONG_LABEL,
        inputType: 'text',
        labelAlwaysVisible: true,
    },
};

export const LongLabelTextarea: Story = {
    name: 'Long label - textarea (filled)',
    args: {
        value: 'Bereits eingegeben',
        labelText: VERY_LONG_LABEL,
        inputType: 'textarea',
    },
};

export const LongLabelWithError: Story = {
    name: 'Long label - required with error',
    render: () => {
        const control = new FormControl('', Validators.required);
        control.markAsTouched();
        return {
            props: { formGroup: new FormGroup({ value: control }) },
            template: `
                <puibe-form-field class="w-1/2" [formGroup]="formGroup">
                    <label puibeLabel>${LONG_LABEL}</label>
                    <input puibeInput type="text" formControlName="value" />
                </puibe-form-field>`,
        };
    },
};

export const LongLabelWithErrorAlwaysVisible: Story = {
    name: 'Long label - required with error (always visible)',
    render: () => {
        const control = new FormControl('', Validators.required);
        control.markAsTouched();
        return {
            props: { formGroup: new FormGroup({ value: control }) },
            template: `
                <puibe-form-field class="w-1/2" [formGroup]="formGroup">
                    <label puibeLabel [alwaysVisible]="true">${LONG_LABEL}</label>
                    <input puibeInput type="text" formControlName="value" />
                </puibe-form-field>`,
        };
    },
};

export const LongLabelsStacked: Story = {
    name: 'Long labels - stacked (no overlap between fields)',
    render: () => ({
        props: {
            formGroup: new FormGroup({
                first: new FormControl('Erster Wert'),
                second: new FormControl('Zweiter Wert'),
            }),
        },
        template: `
            <div class="flex w-1/2 flex-col gap-4" [formGroup]="formGroup">
                <p>Two stacked fields with long labels, the lower label grows upwards and does not overlap the field above it.</p>
                <puibe-form-field>
                    <label puibeLabel>${VERY_LONG_LABEL}</label>
                    <textarea puibeInput formControlName="first"></textarea>
                </puibe-form-field>
                <puibe-form-field>
                    <label puibeLabel>${LONG_LABEL}</label>
                    <input puibeInput type="text" formControlName="second" />
                </puibe-form-field>
            </div>`,
    }),
};

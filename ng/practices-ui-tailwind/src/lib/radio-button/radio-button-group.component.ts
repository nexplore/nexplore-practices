import {
    ChangeDetectionStrategy,
    Component,
    computed,
    contentChildren,
    forwardRef,
    inject,
    input,
    model,
    output,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { PuiReadonlyDirective } from '@nexplore/practices-ng-forms';
import { PuiFormFieldDirective } from '@nexplore/practices-ng-forms/signal-forms';
import { PuiLabelPipe } from '../labels/label.pipe';
import { connectFormField, FormFieldService } from '../form-field/form-field.service';
import { toValidationMessages } from '../form-field/validation-messages';
import { PuiIconComponent } from '../icons/icon.component';

import { PuiReadonlyLabelValueComponent } from '../readonly-label-value/readonly-label-value.component';
import { PUI_RADIO_BUTTON_GROUP } from './radio-button-group.token';
import { PuiRadioButtonComponent } from './radio-button.component';

let nextUniqueId = 0;

/**
 * A group of `pui-radio-button` elements for one field (Signal Forms `FormValueControl`), with a common legend,
 * validation messages and readonly display.
 *
 * ```html
 * <pui-radio-button-group legend="Size" [formField]="form.size">
 *     <pui-radio-button value="s" label="Small" />
 *     <pui-radio-button value="l" label="Large" />
 * </pui-radio-button-group>
 * ```
 */
@Component({
    selector: 'pui-radio-button-group',
    providers: [{ provide: PUI_RADIO_BUTTON_GROUP, useExisting: forwardRef(() => PuiRadioButtonGroupComponent) }],
    templateUrl: './radio-button-group.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconComponent, PuiLabelPipe, PuiReadonlyLabelValueComponent],
    hostDirectives: [PuiFormFieldDirective],
    host: { class: 'pui-radio-button-group' },
})
export class PuiRadioButtonGroupComponent implements FormValueControl<unknown> {
    private readonly _formFieldService = inject(FormFieldService);
    private readonly _readonlyDirective = inject(PuiReadonlyDirective, { optional: true });

    readonly useSmallTextForReadonlyLabel = input<boolean | null>(null);

    /** The name of the radio buttons. Defaults to the name of the field, or a generated, unique name. */
    readonly name = input('');

    readonly hideOptional = input(false);

    readonly legend = input<string>();

    readonly isLegendSrOnly = input(false);

    readonly legendAsLabel = input(false);

    readonly hint = input<string>();

    readonly displayInline = input(false);

    readonly gapVariant = input<'default' | 'large'>('default');

    readonly hideGroupBorder = input(false);

    readonly readonlyEmptyValuePlaceholder = input<string>();

    /** The value of the selected radio button (the value of the field). */
    readonly value = model<unknown>(null);

    /** Whether the radio buttons are disabled (set by the field when bound with `[formField]`). */
    readonly disabled = input(false);

    /** Emits when the user selected a radio button, which marks the field as touched. */
    readonly touch = output<void>();

    private readonly _radioButtons = contentChildren(PuiRadioButtonComponent, { descendants: true });

    private readonly _generatedName = `pui-radio-button-group-${nextUniqueId++}`;
    private readonly _status = this._formFieldService.statusSignal;

    /** The name of the radio buttons. */
    readonly groupName = computed(() => this.name() || this._generatedName);

    /** Whether the field is required. */
    readonly isRequired = this._formFieldService.requiredSignal;

    readonly displayAsInvalid = this._formFieldService.displayAsInvalidSignal;

    protected readonly isPending = computed(() => this._status() === 'PENDING');

    protected readonly isDirty = this._formFieldService.dirtySignal;

    protected readonly validationMessages = computed(() => {
        const state = this._formFieldService.stateSignal();
        return state && this.displayAsInvalid() ? toValidationMessages(state.errors(), state.value()) : [];
    });

    protected readonly isOptional = computed(
        () => !!this._formFieldService.stateSignal() && !this.isRequired() && !this.hideOptional()
    );

    protected readonly isReadonly = computed(() => !!this._readonlyDirective?.isReadonlySignal());

    /** The label of the selected radio button, for the readonly display. */
    protected readonly selectedLabel = computed(
        () =>
            this._radioButtons()
                .find((radioButton) => this.isSelected(radioButton.value()))
                ?.label() ?? ''
    );

    constructor() {
        connectFormField();
    }

    /** Whether `value` is the value of the field. Objects are compared by their JSON representation. */
    isSelected(value: unknown): boolean {
        const selected = this.value();
        return selected != null && JSON.stringify(selected) === JSON.stringify(value);
    }

    /** Selects the value of a radio button (called by the radio buttons). */
    select(value: unknown) {
        this.value.set(value);
        this.markAsTouched();
    }

    /** Marks the field as touched (called by the radio buttons). */
    markAsTouched() {
        this.touch.emit();
        this._formFieldService.markAsTouched();
    }
}

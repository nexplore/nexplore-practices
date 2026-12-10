import { ChangeDetectionStrategy, Component, computed, inject, input, model, output } from '@angular/core';
import type { FormCheckboxControl } from '@angular/forms/signals';
import { PuiReadonlyDirective } from '@nexplore/practices-ng-forms';
import { PuiFormFieldDirective } from '@nexplore/practices-ng-forms/signal-forms';
import { TranslateModule } from '@ngx-translate/core';
import { connectFormField, FormFieldService } from '../form-field/form-field.service';
import { toValidationMessages } from '../form-field/validation-messages';
import { PuiReadonlyLabelValueComponent } from '../readonly-label-value/readonly-label-value.component';
import { PuiCheckboxGroupComponent } from './checkbox-group.component';

let nextUniqueId = 0;

/**
 * A checkbox for a boolean field (Signal Forms `FormCheckboxControl`). Use it alone or inside a `pui-checkbox-group`.
 *
 * ```html
 * <pui-checkbox label="I agree" [formField]="form.agree" />
 * ```
 */
@Component({
    selector: 'pui-checkbox',
    templateUrl: './checkbox.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TranslateModule, PuiReadonlyLabelValueComponent],
    hostDirectives: [PuiFormFieldDirective],
})
export class PuiCheckboxComponent implements FormCheckboxControl {
    private readonly _formFieldService = inject(FormFieldService);
    private readonly _readonlyDirective = inject(PuiReadonlyDirective, { optional: true });

    /** The group the checkbox is in, if any. */
    protected readonly group = inject(PuiCheckboxGroupComponent, { optional: true });

    readonly id = 'pui-checkbox-' + nextUniqueId++;

    readonly useSmallTextForReadonlyLabel = input<boolean | null>(null);

    readonly label = input<string>();

    /**
     * If true, the label will be aligned vertically to the start of the checkbox.
     */
    readonly alignLabelStart = input(false);

    readonly description = input<string>();

    /** Whether the checkbox is checked (the value of the field). */
    readonly checked = model(false);

    /** Whether the checkbox is disabled (set by the field when bound with `[formField]`). */
    readonly disabled = input(false);

    /** Emits when the user leaves the checkbox, which marks the field as touched. */
    readonly touch = output<void>();

    /** Whether the field is required. */
    readonly isRequired = this._formFieldService.requiredSignal;

    readonly displayAsInvalid = this._formFieldService.displayAsInvalidSignal;

    readonly isPending = computed(() => this._formFieldService.statusSignal() === 'PENDING');

    readonly isDirty = this._formFieldService.dirtySignal;

    /** The validation messages, while the checkbox is displayed as invalid. */
    readonly validationMessages = computed(() => {
        const state = this._formFieldService.stateSignal();
        return state && this.displayAsInvalid() ? toValidationMessages(state.errors(), state.value()) : [];
    });

    protected readonly isReadonly = computed(() => !!this._readonlyDirective?.isReadonlySignal());

    protected readonly errorId = computed(() => (this.group?.id ?? this.id) + '-error');

    constructor() {
        connectFormField();
    }

    protected onInputChange(checked: boolean) {
        this.checked.set(checked);
        if (this.group) {
            this.group.markAsTouched();
        } else {
            this.markAsTouched();
        }
    }

    /** Marks the field as touched. */
    markAsTouched() {
        this.touch.emit();
        this._formFieldService.markAsTouched();
    }
}

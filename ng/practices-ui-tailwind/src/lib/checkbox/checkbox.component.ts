import {
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    input,
    model,
    output,
} from '@angular/core';
import type { FormCheckboxControl } from '@angular/forms/signals';
import { PuiReadonlyDirective } from '@nexplore/practices-ng-forms';
import { PuiFormFieldDirective } from '@nexplore/practices-ng-forms/signal-forms';
import { PuiLabelPipe } from '../labels/label.pipe';
import { connectFormField, FormFieldService } from '../form-field/form-field.service';
import { toValidationMessages } from '../form-field/validation-messages';
import { PuiReadonlyLabelValueComponent } from '../readonly-label-value/readonly-label-value.component';
import { PuiCheckboxGroupComponent } from './checkbox-group.component';
import { PuiIconComponent } from '../icons/icon.component';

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
    imports: [PuiLabelPipe, PuiReadonlyLabelValueComponent, PuiIconComponent],
    hostDirectives: [PuiFormFieldDirective],
    host: {
        class: 'pui-checkbox',
        '[attr.title]': 'title() || null',
    },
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
    readonly alignLabelStart = input(false, { transform: booleanAttribute });

    readonly description = input<string>();

    /**
     * Title attribute on the host and `aria-label` on the native checkbox (useful when there is no visible label,
     * e.g. in a table row).
     */
    readonly title = input<string | undefined>(undefined);

    /**
     * If true, removes outer spacing (padding, right margin) and the reserved validation message area.
     */
    readonly inline = input(false, { transform: booleanAttribute });

    /**
     * Tab index applied to the native checkbox input.
     */
    readonly tabIndex = input<number | null | undefined>(undefined);

    /**
     * Size of the checkbox box in pixels. Defaults to the regular checkbox size.
     */
    readonly size = input<number | null | undefined>(undefined);

    /**
     * Indeterminate visual and DOM state (e.g. for a partially-selected select-all checkbox).
     */
    readonly indeterminate = input(false, { transform: booleanAttribute });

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

    protected readonly ariaDescribedBy = computed(() => {
        if (this.group) {
            return this.errorId();
        }
        return this.inline() ? null : this.errorId();
    });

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

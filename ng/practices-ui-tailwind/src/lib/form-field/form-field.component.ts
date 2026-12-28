import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, contentChild, forwardRef, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { PuiReadonlyDirective } from '@nexplore/practices-ng-forms';
import { PuiFormFieldDirective } from '@nexplore/practices-ng-forms/signal-forms';
import { filter, fromEvent, map, switchMap } from 'rxjs';
import { FORM_CONFIG, PuiFormFieldLabelPlacement } from '../form/form.config';
import { PuiIconComponent } from '../icons/icon.component';
import { PuiLabelPipe } from '../labels/label.pipe';
import { PuiReadonlyLabelValueComponent } from '../readonly-label-value/readonly-label-value.component';
import { FormFieldIconConfig, FormFieldService } from './form-field.service';
import { PUI_LABEL_FIELD } from './form-field.token';
import { PuiLabelDirective } from './label.directive';
import { toValidationMessages } from './validation-messages';

const iconContainerDefaultClassName =
    'absolute right-0.5 top-0.5 z-10 flex h-control-inner items-center rounded-r-field';
const iconDefaultClassName = 'size-5 mx-3';
const iconFilledClassName = 'w-control h-control -mr-0.5 mt-0 border-t border-r border-b border-input';
const iconInvertedClassName = 'bg-control-button-inverted fill-current text-control-button-inverted-foreground';

const overlayTextDefaultClassName =
    'pr-control pl-field-start h-control border rounded-field w-full flex items-center pointer-events-none cursor-default absolute top-0';
const overlayTextInvalidClassName = 'border-destructive border-l-control-invalid';
const overlayTextValidClassName = 'border-input';
const overlayTextDisabledClassName = 'bg-muted';
const overlayTextFocusClassName = 'outline-1 outline-ring';
const overlayTextEmptyUntouchedAndValidClassName = 'border-input/60';
const overlayTextFilledClassName = 'border-l-(length:--field-filled-edge) text-foreground';
const overlayTextEmptyClassName = 'text-muted-foreground';

/**
 * Wraps a form control (`puiInput`) with its label, validation messages, icons and the readonly display.
 *
 * Defaults to a stacked label above the control (`labelPlacement="stacked"`). Floating labels and the
 * optional badge can be opted into per field or configured globally through `providePracticesTailwind({ forms })`.
 *
 * ```html
 * <pui-form-field>
 *     <label puiLabel>Name</label>
 *     <input puiInput [formField]="form.name" />
 * </pui-form-field>
 * ```
 */
@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconComponent, PuiReadonlyLabelValueComponent, PuiLabelPipe, NgComponentOutlet],
    hostDirectives: [PuiFormFieldDirective],
    selector: 'pui-form-field',
    providers: [{ provide: PUI_LABEL_FIELD, useExisting: forwardRef(() => PuiFormFieldComponent) }],
    templateUrl: './form-field.component.html',
    host: {
        class: 'pui-form-field',
        '[attr.data-label-placement]': 'effectiveLabelPlacement()',
    },
})
export class PuiFormFieldComponent {
    private readonly _formFieldService = inject(FormFieldService);
    private readonly _readonlyDirective = inject(PuiReadonlyDirective, { optional: true });
    private readonly _formConfig = inject(FORM_CONFIG, { optional: true });

    readonly useSmallTextForReadonlyLabel = input<boolean | null>(null);

    /**
     * Label placement variant (`'stacked'` or `'floating'`).
     * Falls back to `providePracticesTailwind({ forms: { labelPlacement } })`, defaulting to `'stacked'`.
     */
    readonly labelPlacement = input<PuiFormFieldLabelPlacement | undefined>(undefined);

    /**
     * Whether to display the "optional" badge when the bound field is not required.
     * Falls back to `providePracticesTailwind({ forms: { showOptionalBadge } })`, defaulting to `true`
     * for `'floating'` and `false` for `'stacked'`.
     */
    readonly showOptionalBadge = input<boolean | undefined>(undefined);

    readonly hideOptional = input(false);

    readonly readonlyEmptyValuePlaceholder = input<string>();

    readonly label = contentChild(PuiLabelDirective);

    /** Resolved label placement after combining per-field input, global `FORM_CONFIG`, and default `'stacked'`. */
    readonly effectiveLabelPlacement = computed<PuiFormFieldLabelPlacement>(
        () => this.labelPlacement() ?? this._formConfig?.labelPlacement ?? 'stacked'
    );

    /** Resolved optional-badge visibility after combining per-field input, global `FORM_CONFIG`, and placement default. */
    readonly effectiveShowOptionalBadge = computed<boolean>(
        () =>
            this.showOptionalBadge() ??
            this._formConfig?.showOptionalBadge ??
            this.effectiveLabelPlacement() === 'floating'
    );

    protected readonly isReadonly = computed(() => !!this._readonlyDirective?.isReadonlySignal());

    /** The text of the label, shown in the readonly display. */
    protected readonly labelText = computed(() => this.label()?.text());

    protected readonly readonlyValue = toSignal(this._formFieldService.readonlyValue$);
    protected readonly hasReadonlyValue = computed(() => {
        const value = this.readonlyValue();
        return !!value || (value as unknown) === 0;
    });

    protected readonly id = toSignal(this._formFieldService.id$, { requireSync: true });
    private readonly _status = this._formFieldService.statusSignal;
    private readonly _loading = toSignal(this._formFieldService.loading$, { requireSync: true });
    private readonly _icon = toSignal(this._formFieldService.icon$, { requireSync: true });
    private readonly _clearable = toSignal(this._formFieldService.clearable$, { requireSync: true });
    private readonly _overlayText = toSignal(this._formFieldService.overlayText$, { requireSync: true });
    private readonly _value = this._formFieldService.valueSignal;
    protected readonly filled = computed(() => {
        const value = this._value();
        return Array.isArray(value) ? value.length > 0 : value != null && value !== '';
    });
    private readonly _placeholder = toSignal(this._formFieldService.placeholder$);
    private readonly _labelAsPlaceholder = toSignal(this._formFieldService.labelAsPlaceholder$, { requireSync: true });

    /** The text the user typed into the control (`input` events), before it reaches the form value. */
    private readonly _inputText = toSignal(
        this._formFieldService.element$.pipe(
            filter((element) => !!element),
            switchMap((element) => fromEvent<InputEvent>(element, 'input')),
            map((event) => (event.target as HTMLInputElement | null)?.value)
        )
    );

    protected readonly displayAsInvalid = this._formFieldService.displayAsInvalidSignal;
    protected readonly dirty = this._formFieldService.dirtySignal;
    protected readonly ariaDescription = toSignal(this._formFieldService.ariaDescription$, { requireSync: true });

    protected readonly isOptional = computed(
        () =>
            !!this._formFieldService.stateSignal() &&
            !this._formFieldService.requiredSignal() &&
            this.effectiveShowOptionalBadge() &&
            !this.hideOptional()
    );
    private readonly _invalid = computed(() => this._status() === 'INVALID');
    protected readonly disabled = computed(() => this._status() === 'DISABLED');
    protected readonly pending = computed(() => this._status() === 'PENDING' || this._loading() === true);

    protected readonly iconComponent = computed(() => this._icon()?.component ?? null);
    protected readonly iconInputs = computed(() => this._icon()?.inputs);
    protected readonly clickableIconInputs = computed(() => ({ size: 'fit', ...this._icon()?.inputs }));

    protected readonly showCustomIcon = computed(() => {
        const icon = this._icon();
        return !!icon && (icon.showOnlyIfValid ? !this._invalid() && !this.pending() : true);
    });

    private readonly _iconClickable = computed(
        () => this.showCustomIcon() && !this.disabled() && !!this._icon()?.clickable
    );

    protected readonly isClearable = computed(() => this._clearable() && !this.disabled());

    protected readonly iconClassName = iconDefaultClassName;

    protected readonly isCustomIconFilled = computed(() => !!this._icon()?.fill);

    protected readonly customIconClassName = computed(() => {
        const icon = this._icon();
        return this.showCustomIcon() && icon
            ? this._getCustomIconClassName(this.displayAsInvalid(), this.disabled(), icon)
            : '';
    });

    protected readonly customIconClickable = computed(() => !!this._icon()?.clickable);

    protected readonly customIconTitle = computed(() => this._icon()?.title);

    protected readonly overlayTextValue = computed(() => this._overlayText()?.text);

    protected readonly overlayTextClassName = computed(() => {
        const overlayText = this._overlayText();
        return overlayText
            ? this._getOverlayTextClassName(
                  this.displayAsInvalid(),
                  this.disabled(),
                  overlayText.isFocused,
                  this._value()
              )
            : '';
    });

    protected readonly iconContainerClassName = computed(() =>
        this._getIconContainerClassName(this.displayAsInvalid(), this.customIconClickable(), this.disabled())
    );

    protected readonly errorMessages = computed(() => {
        const state = this._formFieldService.stateSignal();
        return state && this.displayAsInvalid() ? toValidationMessages(state.errors(), state.value()) : [];
    });

    /**
     * Whether the floating label should be shown above the form field: while the field has a value
     * (or text was typed), or if it has a custom placeholder.
     */
    readonly shouldShowLabelAboveField = computed(() => {
        const placeholder = this._placeholder();
        return !!this._value() || !!this._inputText() || (!!placeholder && placeholder !== this._labelAsPlaceholder());
    });

    protected onClear() {
        if (this.isClearable()) {
            this._formFieldService.emitClear();
        }
    }

    protected onIconClick(event: MouseEvent) {
        if (this._iconClickable()) {
            this._formFieldService.emitIconClick(event);
        }
    }

    private _getCustomIconClassName(invalid: boolean, disabled: boolean, icon: FormFieldIconConfig): string {
        return (
            (icon.className ?? '') +
            ' ' +
            (icon.fill ? iconFilledClassName + (invalid ? ' border-destructive' : '') : iconDefaultClassName) +
            (icon.clickable && !disabled
                ? ' cursor-pointer ' +
                  (icon.invert ? 'hover:bg-control-button-inverted-hover' : 'hover:bg-control-button-hover')
                : '') +
            (icon.invert ? ' ' + iconInvertedClassName : '')
        );
    }

    private _getIconContainerClassName(invalid: boolean, clickable: boolean, disabled: boolean): string {
        return [
            iconContainerDefaultClassName,
            invalid ? 'border-destructive' : '',
            disabled ? 'bg-muted' : 'bg-surface',
            clickable ? '' : 'pointer-events-none',
        ].join(' ');
    }

    private _getOverlayTextClassName(
        invalid: boolean,
        disabled: boolean,
        focus: boolean | undefined,
        value: unknown
    ): string {
        return [
            overlayTextDefaultClassName,
            invalid
                ? overlayTextInvalidClassName
                : !value && !focus
                  ? overlayTextEmptyUntouchedAndValidClassName
                  : overlayTextValidClassName,
            disabled ? overlayTextDisabledClassName : 'bg-surface',
            focus ? overlayTextFocusClassName : '',
            value ? overlayTextFilledClassName : overlayTextEmptyClassName,
        ].join(' ');
    }
}

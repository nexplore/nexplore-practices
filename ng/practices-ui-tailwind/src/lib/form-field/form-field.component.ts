import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, contentChild, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { PuiReadonlyDirective } from '@nexplore/practices-ng-forms';
import { PuiFormFieldDirective } from '@nexplore/practices-ng-forms/signal-forms';
import { TranslateModule } from '@ngx-translate/core';
import { filter, fromEvent, map, switchMap } from 'rxjs';
import { PuiIconCloseComponent } from '../icons/icon-close.component';
import { PuiIconInvalidComponent } from '../icons/icon-invalid.component';
import { PuiIconSpinnerComponent } from '../icons/icon-spinner.component';
import { PuiReadonlyLabelValueComponent } from '../readonly-label-value/readonly-label-value.component';
import { FormFieldIconConfig, FormFieldService } from './form-field.service';
import { PuiLabelDirective } from './label.directive';
import { toValidationMessages } from './validation-messages';

const iconContainerDefaultClassName =
    'absolute right-[2px] top-[2px] z-10 flex h-[calc(var(--spacing-pui-controlsize)-4px))] items-center';
const iconDefaultClassName = 'h-8 w-8 mb-[2px] mr-4';
const iconFilledClassName =
    'w-pui-controlsize h-pui-controlsize -mr-[2px] mt-0 border-t border-r border-b border-bordercontrol';
const iconInvertedClassName = 'bg-controlbutton-inverted fill-white';

const overlayTextDefaultClassName =
    'pr-pui-controlsize pl-6 h-pui-controlsize border w-full flex items-center pointer-events-none cursor-default absolute top-0';
const overlayTextInvalidClassName = 'border-red border-l-pui-controlinvalidbordersize';
const overlayTextValidClassName = 'border-bordercontrol';
const overlayTextDisabledClassName = 'bg-light-gray';
const overlayTextFocusClassName = 'border-2 rounded';
const overlayTextEmptyUntouchedAndValidClassName = 'border-bordercontrol/60';
const overlayTextFilledClassName = 'border-l-pui-controlinvalidbordersize text-foreground';
const overlayTextEmptyClassName = 'text-foreground/60';

/**
 * Wraps a form control (`puiInput`) with its label, validation messages, icons and the readonly display.
 *
 * The control is bound with the Signal Forms `[formField]` directive. Its field state (value, required, errors,
 * disabled, pending, touched) is read through the `FormFieldService` (of `@nexplore/practices-ng-forms/signal-forms`).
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
    imports: [
        PuiIconInvalidComponent,
        PuiIconSpinnerComponent,
        PuiIconCloseComponent,
        PuiReadonlyLabelValueComponent,
        TranslateModule,
        NgComponentOutlet,
    ],
    hostDirectives: [PuiFormFieldDirective],
    selector: 'pui-form-field',
    templateUrl: './form-field.component.html',
    host: { class: 'block' },
})
export class PuiFormFieldComponent {
    private readonly _formFieldService = inject(FormFieldService);
    private readonly _readonlyDirective = inject(PuiReadonlyDirective, { optional: true });

    readonly useSmallTextForReadonlyLabel = input<boolean | null>(null);

    readonly hideOptional = input(false);

    readonly readonlyEmptyValuePlaceholder = input<string>();

    readonly label = contentChild(PuiLabelDirective);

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
    private readonly _placeholder = toSignal(this._formFieldService.placeholder$);
    private readonly _labelAsPlaceholder = toSignal(this._formFieldService.labelAsPlaceholder$, { requireSync: true });

    /** The text the user typed into the control (`input` events), before it reaches the form value. */
    private readonly _inputText = toSignal(
        this._formFieldService.element$.pipe(
            filter((element) => !!element),
            switchMap((element) => fromEvent<InputEvent>(element, 'input')),
            map((event) => (event.target as HTMLInputElement | null)?.value),
        ),
    );

    protected readonly displayAsInvalid = this._formFieldService.displayAsInvalidSignal;
    protected readonly dirty = this._formFieldService.dirtySignal;
    protected readonly ariaDescription = toSignal(this._formFieldService.ariaDescription$, { requireSync: true });

    protected readonly isOptional = computed(
        () =>
            !!this._formFieldService.stateSignal() && !this._formFieldService.requiredSignal() && !this.hideOptional(),
    );
    private readonly _invalid = computed(() => this._status() === 'INVALID');
    protected readonly disabled = computed(() => this._status() === 'DISABLED');
    protected readonly pending = computed(() => this._status() === 'PENDING' || this._loading() === true);

    protected readonly iconComponent = computed(() => this._icon()?.component ?? null);

    protected readonly showCustomIcon = computed(() => {
        const icon = this._icon();
        return !!icon && (icon.showOnlyIfValid ? !this._invalid() && !this.pending() : true);
    });

    private readonly _iconClickable = computed(
        () => this.showCustomIcon() && !this.disabled() && !!this._icon()?.clickable,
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
                  this._value(),
              )
            : '';
    });

    protected readonly iconContainerClassName = computed(() =>
        this._getIconContainerClassName(this.displayAsInvalid(), this.customIconClickable(), this.disabled()),
    );

    protected readonly errorMessages = computed(() => {
        const state = this._formFieldService.stateSignal();
        return state && this.displayAsInvalid() ? toValidationMessages(state.errors(), state.value()) : [];
    });

    /**
     * Whether the label should be shown above the form field: while the field has a value (or text was typed),
     * or if it has a custom placeholder.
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
            (icon.fill ? iconFilledClassName + (invalid ? ' border-red' : '') : iconDefaultClassName) +
            (icon.clickable && !disabled
                ? ' cursor-pointer ' +
                  (icon.invert ? 'hover:bg-controlbutton-inverted-hover' : 'hover:bg-controlbutton-hover')
                : '') +
            (icon.invert ? ' ' + iconInvertedClassName : '')
        );
    }

    private _getIconContainerClassName(invalid: boolean, clickable: boolean, disabled: boolean): string {
        return [
            iconContainerDefaultClassName,
            invalid ? 'border-red' : '',
            disabled ? 'bg-light-gray' : 'bg-white',
            clickable ? '' : 'pointer-events-none',
        ].join(' ');
    }

    private _getOverlayTextClassName(
        invalid: boolean,
        disabled: boolean,
        focus: boolean | undefined,
        value: unknown,
    ): string {
        return [
            overlayTextDefaultClassName,
            invalid
                ? overlayTextInvalidClassName
                : !value && !focus
                  ? overlayTextEmptyUntouchedAndValidClassName
                  : overlayTextValidClassName,
            disabled ? overlayTextDisabledClassName : '',
            focus ? overlayTextFocusClassName : '',
            value ? overlayTextFilledClassName : overlayTextEmptyClassName,
        ].join(' ');
    }
}

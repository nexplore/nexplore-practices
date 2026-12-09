import {
    AfterViewInit,
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    Injector,
    computed,
    contentChildren,
    forwardRef,
    inject,
    input,
    signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, NgControl } from '@angular/forms';
import { PuiFormFieldDirective, PuiFormFieldService, PuiReadonlyDirective } from '@nexplore/practices-ng-forms';
import { TranslateModule } from '@ngx-translate/core';
import { toValidationMessages } from '../form-field/validation-messages';
import { PuiIconInvalidComponent } from '../icons/icon-invalid.component';
import { PuiIconSpinnerComponent } from '../icons/icon-spinner.component';
import { PuiReadonlyLabelValueComponent } from '../readonly-label-value/readonly-label-value.component';
import { PuiRadioButtonComponent } from './radio-button.component';

let nextUniqueId = 0;

/**
 * A group of `pui-radio-button` elements for one form control, with a common legend, validation messages and
 * readonly display.
 */
@Component({
    selector: 'pui-radio-button-group',
    templateUrl: './radio-button-group.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconInvalidComponent, TranslateModule, PuiIconSpinnerComponent, PuiReadonlyLabelValueComponent],
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            multi: true,
            useExisting: forwardRef(() => PuiRadioButtonGroupComponent),
        },
    ],
    hostDirectives: [PuiFormFieldDirective],
    host: { class: 'block' },
})
export class PuiRadioButtonGroupComponent implements ControlValueAccessor, AfterViewInit {
    private readonly _formFieldService = inject(PuiFormFieldService);
    private readonly _injector = inject(Injector);
    private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly _readonlyDirective = inject(PuiReadonlyDirective, { optional: true });

    private _onChange: (value: unknown) => void = () => undefined;
    private _onTouched: () => void = () => undefined;
    private _touched = false;

    readonly useSmallTextForReadonlyLabel = input<boolean | null>(null);

    /** The name of the radio buttons. Defaults to a generated, unique name. */
    readonly name = input<string>();

    readonly hideOptional = input(false);

    readonly legend = input<string>();

    readonly isLegendSrOnly = input(false);

    readonly legendAsLabel = input(false);

    readonly hint = input<string>();

    readonly displayInline = input(false);

    readonly gapVariant = input<'default' | 'large'>('default');

    readonly hideGroupBorder = input(false);

    readonly readonlyEmptyValuePlaceholder = input<string>();

    private readonly _radioButtons = contentChildren(PuiRadioButtonComponent, { descendants: true });

    private readonly _generatedName = `pui-radio-button-group-${nextUniqueId++}`;
    private readonly _value = signal<unknown>(null);
    private readonly _disabled = signal(false);
    private readonly _status = toSignal(this._formFieldService.status$);
    private readonly _isRequired = toSignal(this._formFieldService.isRequired$);
    private readonly _errors = toSignal(this._formFieldService.errors$);

    /** The name of the radio buttons. */
    readonly groupName = computed(() => this.name() ?? this._generatedName);

    /** Whether the form control is disabled. */
    readonly disabled = this._disabled.asReadonly();

    readonly required = computed(() => !!this._isRequired());

    readonly displayAsInvalid = toSignal(this._formFieldService.displayAsInvalid$, { initialValue: false });

    protected readonly pending = computed(() => this._status() === 'PENDING');

    protected readonly dirty = toSignal(this._formFieldService.dirty$, { initialValue: false });

    protected readonly errors = computed(() => toValidationMessages(this._errors()));

    protected readonly isOptional = computed(() => this._isRequired() === false && !this.hideOptional());

    protected readonly isReadonly = computed(() => !!this._readonlyDirective?.isReadonlySignal());

    /** The label of the selected radio button, for the readonly display. */
    protected readonly selectedLabel = computed(
        () =>
            this._radioButtons()
                .find((radioButton) => this.isSelected(radioButton.value()))
                ?.label() ?? '',
    );

    ngAfterViewInit(): void {
        // Read lazily: the NgControl depends on this value accessor
        const ngControl = this._injector.get(NgControl);
        this._formFieldService.registerNgControl(ngControl, this._elementRef.nativeElement);
    }

    /** Whether `value` is the value of the form control. Objects are compared by their JSON representation. */
    isSelected(value: unknown): boolean {
        const selected = this._value();
        return selected != null && JSON.stringify(selected) === JSON.stringify(value);
    }

    /** Selects the value of a radio button (called by the radio buttons). */
    select(value: unknown) {
        this._value.set(value);
        this._onChange(value);
        if (!this._touched) {
            this._touched = true;
            this._onTouched();
        }
    }

    /** Marks the form control as touched (called by the radio buttons). */
    markAsTouched() {
        this._formFieldService.markAsTouched();
    }

    writeValue(value: unknown): void {
        this._value.set(value);
    }

    registerOnChange(onChange: (value: unknown) => void): void {
        this._onChange = onChange;
    }

    registerOnTouched(onTouched: () => void): void {
        this._onTouched = onTouched;
    }

    setDisabledState(isDisabled: boolean): void {
        this._disabled.set(isDisabled);
    }
}

import {
    AfterViewInit,
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    Injector,
    computed,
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
import { PuiReadonlyLabelValueComponent } from '../readonly-label-value/readonly-label-value.component';
import { PuiCheckboxGroupComponent } from './checkbox-group.component';

let nextUniqueId = 0;

/**
 * A checkbox for a boolean form control. Use it alone or inside a `pui-checkbox-group`.
 */
@Component({
    selector: 'pui-checkbox',
    templateUrl: './checkbox.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TranslateModule, PuiReadonlyLabelValueComponent],
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            multi: true,
            useExisting: forwardRef(() => PuiCheckboxComponent),
        },
    ],
    hostDirectives: [PuiFormFieldDirective],
})
export class PuiCheckboxComponent implements ControlValueAccessor, AfterViewInit {
    private readonly _injector = inject(Injector);
    private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly _formFieldService = inject(PuiFormFieldService);
    private readonly _readonlyDirective = inject(PuiReadonlyDirective, { optional: true });

    /** The group the checkbox is in, if any. */
    protected readonly group = inject(PuiCheckboxGroupComponent, { optional: true });

    private _onChange: (value: boolean) => void = () => undefined;
    private _onTouched: () => void = () => undefined;

    readonly id = 'pui-checkbox-' + nextUniqueId++;

    readonly useSmallTextForReadonlyLabel = input<boolean | null>(null);

    readonly label = input<string>();

    /**
     * If true, the label will be aligned vertically to the start of the checkbox.
     */
    readonly alignLabelStart = input(false);

    readonly description = input<string>();

    private readonly _checked = signal(false);
    private readonly _disabled = signal(false);

    /** Whether the checkbox is checked (the form value is `true`). */
    readonly checked = this._checked.asReadonly();

    /** Whether the form control is disabled. */
    readonly disabled = this._disabled.asReadonly();

    private readonly _status = toSignal(this._formFieldService.status$);

    readonly required = toSignal(this._formFieldService.isRequired$, { initialValue: false });

    readonly displayAsInvalid = toSignal(this._formFieldService.displayAsInvalid$, { initialValue: false });

    readonly pending = computed(() => this._status() === 'PENDING');

    readonly dirty = toSignal(this._formFieldService.dirty$, { initialValue: false });

    private readonly _errors = toSignal(this._formFieldService.errors$);

    /** The validation messages, while the checkbox is displayed as invalid. */
    readonly errors = computed(() => toValidationMessages(this._errors()));

    protected readonly isReadonly = computed(() => !!this._readonlyDirective?.isReadonlySignal());

    protected readonly errorId = computed(() => (this.group?.id ?? this.id) + '-error');

    ngAfterViewInit(): void {
        // Read lazily: the NgControl depends on this value accessor
        const ngControl = this._injector.get(NgControl);
        this._formFieldService.registerNgControl(ngControl, this._elementRef.nativeElement);
    }

    protected onInputChange(checked: boolean) {
        this._checked.set(checked);
        if (this.group) {
            this.group.markAsTouched();
        } else {
            this.markAsTouched();
        }
        this._onChange(checked);
    }

    /** Marks the form control as touched. */
    markAsTouched() {
        this._formFieldService.markAsTouched();
        this._onTouched();
    }

    writeValue(value: unknown): void {
        this._checked.set(value === true);
    }

    registerOnChange(onChange: (value: boolean) => void): void {
        this._onChange = onChange;
    }

    registerOnTouched(onTouched: () => void): void {
        this._onTouched = onTouched;
    }

    setDisabledState(isDisabled: boolean): void {
        this._disabled.set(isDisabled);
    }
}

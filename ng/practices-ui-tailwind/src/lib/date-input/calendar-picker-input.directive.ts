import { DatePipe } from '@angular/common';
import { DestroyRef, Directive, ElementRef, forwardRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ControlValueAccessor, NG_VALIDATORS, NG_VALUE_ACCESSOR, Validator } from '@angular/forms';
import { TranslateService } from '@ngx-translate/core';
import { isValid } from 'date-fns/isValid';
import { FormFieldService } from '../form-field/form-field.service';
import { PuiIconDatepickerComponent } from '../icons/icon-datepicker.component';
import { PuiCalendarPickerAnchorDirective } from './calendar-picker-anchor.directive';
import { AllowedViewModesArray } from './calendar/calendar.component';
import { PuiCalendarPeriodValidationService } from './services/calendar-period-validation.service';
import { CalendarPeriodType, DateInput, PuiCalendarPeriodService } from './services/calendar-period.service';

/**
 * The text input of a date, month or year (used as host directive by the date, month and year inputs).
 * @internal
 */
@Directive({
    selector: 'input[puiCalendarPickerInput]',
    providers: [
        DatePipe,
        {
            provide: NG_VALUE_ACCESSOR,
            multi: true,
            useExisting: forwardRef(() => PuiCalendarPickerInputDirective),
        },
        {
            provide: NG_VALIDATORS,
            useExisting: forwardRef(() => PuiCalendarPickerInputDirective),
            multi: true,
        },
    ],
    host: {
        inputmode: 'numeric',
        '[attr.disabled]': 'disabled() ? "" : null',
        '(change)': 'onChange()',
        '(keydown)': 'onKeydown($event)',
        '(focus)': 'updateAriaDescription()',
    },
})
export class PuiCalendarPickerInputDirective implements OnInit, ControlValueAccessor, Validator {
    private readonly _inputElement = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
    private readonly _formFieldService = inject(FormFieldService);
    private readonly _calendarPeriodService = inject(PuiCalendarPeriodService);
    private readonly _datepipe = inject(DatePipe);
    private readonly _translate = inject(TranslateService);
    private readonly _calendarPicker = inject(PuiCalendarPickerAnchorDirective);
    private readonly _validationService = inject(PuiCalendarPeriodValidationService);
    private readonly _destroyRef = inject(DestroyRef);

    private readonly _date = signal<Date | null>(null);
    private _onChangeHandler?: (date: DateInput) => void;
    private _onTouched?: () => void;

    // Configured by the input directives (date, month, year) via `configure`
    readonly type = signal<CalendarPeriodType>('date');

    readonly helpDescriptionKey = signal('Practices.Labels_DatePicker_HelpDescription');

    readonly getModelValueHandler = signal<(date: Date | null) => DateInput>((date) => date);

    protected readonly disabled = signal(false);

    constructor() {
        // The value is a formatted text, which a native date input would reject. Removed immediately (not with a host
        // binding), since the form value can be written before the first change detection.
        this._inputElement.removeAttribute('type');

        this.updateAriaDescription();

        // Writes the date the user picked in the calendar into the input and the form
        this._calendarPicker.calendarDateChange.subscribe((date) => {
            this._date.set(date);
            this._setInputValue(date);
            this._onChangeNgModel(date);
        });

        // Timeout so the description is not read out, in case focus is shifting to the datepicker overlay
        this._calendarPicker.calendarOpenChange.subscribe(() => setTimeout(() => this.updateAriaDescription()));
    }

    configure(options: {
        type: CalendarPeriodType;
        helpDescriptionKey: string;
        getModelValueHandler?: (date: Date | null) => DateInput;
        calendarAllowedViewModes: AllowedViewModesArray;
    }) {
        this.type.set(options.type);
        this.helpDescriptionKey.set(options.helpDescriptionKey);
        if (options.getModelValueHandler) {
            this.getModelValueHandler.set(options.getModelValueHandler);
        }
        // Only used if `calendarAllowedViewModes` is not bound
        this._calendarPicker.setDefaultCalendarAllowedViewModes(options.calendarAllowedViewModes);
    }

    ngOnInit(): void {
        this._formFieldService.setFocusedPlaceholder(this._calendarPeriodService.getFormatPlaceholder(this.type()));

        this._formFieldService.setReadonlyValueFunction(() => this.getReadOnlyValue());

        this._formFieldService.setIcon({
            component: PuiIconDatepickerComponent,
            fill: true,
            clickable: !this._calendarPicker.disableCalendar(),
            invert: true,
            title: this._translate.instant('Practices.Labels_DatePicker_Open'),
        });

        this._formFieldService.iconClick$.pipe(takeUntilDestroyed(this._destroyRef)).subscribe(() => {
            this._calendarPicker.openOverlay({ side: 'end', initiator: 'button' });
        });
    }

    getReadOnlyValue(): string {
        const value = this.getModelValueHandler()(this._date());
        if (value instanceof Date && isValid(value)) {
            return this._datepipe.transform(value) ?? '';
        }
        if (typeof value === 'string') {
            return value;
        }
        if (typeof value === 'number') {
            return value.toString();
        }
        return '';
    }

    writeValue(date: DateInput): void {
        const parsed = this._calendarPeriodService.parse(this.type(), date, { strict: true });
        this._date.set(parsed);
        this._calendarPicker.setDate(parsed);
        this._setInputValue(parsed);
    }

    registerOnChange(fn: (v: DateInput) => void): void {
        this._onChangeHandler = fn;
    }

    registerOnTouched(fn: () => void): void {
        this._onTouched = fn;
    }

    setDisabledState(isDisabled: boolean): void {
        this._calendarPicker.closeOverlay();
        this.disabled.set(isDisabled);
    }

    validate() {
        const type = this.type();
        return (
            this._validationService.validateInputForPartialValue(this._inputElement, {
                periodType: type,
            }) ??
            this._validationService.validateMinMax(this._date() ?? undefined, {
                periodType: type,
                min: this._calendarPicker.minDate(),
                max: this._calendarPicker.maxDate(),
            })
        );
    }

    protected onChange() {
        this._setNewDate(this._parseCurrentInputValue());
    }

    protected onKeydown(ev: KeyboardEvent) {
        if (ev.code?.startsWith('Key') && !ev.altKey && !ev.ctrlKey) {
            ev.preventDefault();
        } else if (ev.code === 'Enter' || ev.code === 'Space') {
            this._calendarPicker.setDate(this._parseCurrentInputValue());
        }
    }

    /** Composes the description for screen readers, based upon the current state. */
    protected updateAriaDescription() {
        const calendarAvailable =
            !this._calendarPicker.disableCalendar() && !this._calendarPicker.disableCalendarKeyboardActivation();
        const isOpen = this._calendarPicker.isOpen();
        const descriptions = [
            this._inputElement.value,
            'Practices.Labels_DatePicker_Input_Format',
            calendarAvailable && !isOpen && 'Practices.Labels_DatePicker_Input_Keyboard',
            calendarAvailable && isOpen && 'Practices.Labels_DatePicker_KeyboardSubmit',
            isOpen && this.helpDescriptionKey(),
        ];

        const description = descriptions
            .filter((key): key is string => !!key)
            .map((key) =>
                this._translate.instant(key, { format: this._calendarPeriodService.getFormatPlaceholder(this.type()) }),
            )
            .join('\n');

        this._formFieldService.setAriaDescription(description);
    }

    private _parseCurrentInputValue(): Date | null {
        return this._calendarPeriodService.parse(this.type(), this._inputElement.value, { strict: true });
    }

    private _setInputValue(date: Date | null) {
        if (!date) {
            this._inputElement.value = '';
            return;
        }
        const parsed = this._calendarPeriodService.parse(this.type(), date, { strict: true });
        this._inputElement.value = this._calendarPeriodService.format(this.type(), parsed) ?? '';
    }

    private _setNewDate(newDate: Date | null) {
        if (this._date() !== newDate) {
            this._date.set(newDate);
            this._calendarPicker.setDate(newDate);
            this._setInputValue(newDate);
            this._onChangeNgModel(newDate);
        }
        this._onTouched?.();
    }

    private _onChangeNgModel(date: Date | null) {
        if (!this._onChangeHandler) {
            return;
        }
        const validDate = date && isValid(date) ? date : null;
        this._onChangeHandler(this.getModelValueHandler()(validDate));
    }
}

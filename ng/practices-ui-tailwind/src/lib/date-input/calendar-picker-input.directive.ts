import { Overlay } from '@angular/cdk/overlay';
import { DatePipe } from '@angular/common';
import { Directive, ElementRef, forwardRef, HostListener, inject, OnInit, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALIDATORS, NG_VALUE_ACCESSOR, Validator } from '@angular/forms';
import { DestroyService } from '@nexplore/practices-ui';
import { TranslateService } from '@ngx-translate/core';
import { isValid } from 'date-fns/isValid';
import { takeUntil } from 'rxjs';
import { FormFieldService } from '../form-field/form-field.service';
import { PuiIconDatepickerComponent } from '../icons/icon-datepicker.component';
import { setHostAttr } from '../util/utils';
import { PuiCalendarPickerAnchorDirective } from './calendar-picker-anchor.directive';
import { AllowedViewModesArray } from './calendar/calendar.component';
import { PuiCalendarPeriodValidationService } from './services/calendar-period-validation.service';
import { CalendarPeriodType, DateInput, PuiCalendarPeriodService } from './services/calendar-period.service';

@Directive({
    standalone: true,
    selector: 'input[puiCalendarPickerInput]',
    providers: [
        DestroyService,
        Overlay,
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
})
/** @internal */
export class PuiCalendarPickerInputDirective implements OnInit, ControlValueAccessor, Validator {
    protected readonly _elementRef = inject<ElementRef<HTMLInputElement>>(ElementRef);
    protected readonly _formFieldService = inject(FormFieldService);
    protected readonly _destroy$ = inject(DestroyService);
    protected readonly _calendarPeriodService = inject(PuiCalendarPeriodService);
    protected readonly _datepipe = inject(DatePipe);
    protected readonly _translate = inject(TranslateService);
    protected readonly _calendarPicker = inject(PuiCalendarPickerAnchorDirective);
    protected readonly _validationService = inject(PuiCalendarPeriodValidationService);

    @HostListener('change')
    onChange() {
        this._setNewDate(this._parseCurrentInputValue());
    }

    @HostListener('keydown', ['$event'])
    onKeydown(ev: KeyboardEvent) {
        if (ev.code?.startsWith('Key') && !ev.altKey && !ev.ctrlKey) {
            ev.preventDefault();
        } else if (ev.code === 'Enter' || ev.code === 'Space') {
            this._setDatePickerValue(this._parseCurrentInputValue());
        }
    }

    @HostListener('focus')
    onFocus() {
        this._updateAriaDescription();
    }

    private _date: Date | null = null;
    private _onChangeHandler?: (date: DateInput) => void;
    private _onTouched?: () => void;

    // Configured by the input directives (date, month, year) via `configure`
    readonly type = signal<CalendarPeriodType>('date');

    readonly helpDescriptionKey = signal('Practices.Labels_DatePicker_HelpDescription');

    // eslint-disable-next-line @typescript-eslint/member-ordering
    readonly getModelValueHandler = signal<(date: Date | null) => DateInput>((date) => date);

    constructor() {
        const _elementRef = this._elementRef;

        setHostAttr('type', false, _elementRef);
        setHostAttr('inputmode', 'numeric', _elementRef);

        this._updateAriaDescription();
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

        const _iconClickSub = this._formFieldService.iconClick$.pipe(takeUntil(this._destroy$)).subscribe(() => {
            this._calendarPicker.openOverlay({ side: 'end', initiator: 'button' });
        });

        const _calendarDateChangeSub = this._calendarPicker.calendarDateChange$
            .pipe(takeUntil(this._destroy$))
            .subscribe((date) => {
                this._date = date;
                this._setInputValue(date);
                this._onChangeNgModel(date);
            });

        const _calendarOpenChangeSub = this._calendarPicker.calendarOpenChange$
            .pipe(takeUntil(this._destroy$))
            .subscribe((_open) => {
                // Timeout so the description is not read out, in case focus is shifting to the datepicker overlay
                setTimeout(() => {
                    this._updateAriaDescription();
                });
            });
    }

    getReadOnlyValue(): string {
        const value = this.getModelValueHandler()(this._date);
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
        this._date = this._calendarPeriodService.parse(this.type(), date, { strict: true });
        this._setDatePickerValue(this._date ?? null);
        this._setInputValue(this._date ?? null);
    }

    registerOnChange(fn: (v: DateInput) => void): void {
        this._onChangeHandler = fn;
    }

    registerOnTouched(fn: () => void): void {
        this._onTouched = fn;
    }

    setDisabledState?(isDisabled: boolean): void {
        this._calendarPicker.closeOverlay();
        setHostAttr('disabled', isDisabled, this._elementRef);
    }

    validate() {
        const type = this.type();
        return (
            this._validationService.validateInputForPartialValue(this._elementRef.nativeElement, {
                periodType: type,
            }) ??
            this._validationService.validateMinMax(this._date ?? undefined, {
                periodType: type,
                min: this._calendarPicker.minDate(),
                max: this._calendarPicker.maxDate(),
            })
        );
    }

    private _parseCurrentInputValue(): Date | null {
        return this._calendarPeriodService.parse(this.type(), this._elementRef.nativeElement.value, { strict: true });
    }

    private _updateAriaDescription() {
        // Compose a description text based upon the current state.
        const descriptions = [
            this._elementRef.nativeElement.value,
            'Practices.Labels_DatePicker_Input_Format',
            !this._calendarPicker.disableCalendar() &&
                !this._calendarPicker.disableCalendarKeyboardActivation() &&
                !this._calendarPicker.isOpen() &&
                'Practices.Labels_DatePicker_Input_Keyboard',
            !this._calendarPicker.disableCalendar() &&
                !this._calendarPicker.disableCalendarKeyboardActivation() &&
                this._calendarPicker.isOpen() &&
                'Practices.Labels_DatePicker_KeyboardSubmit',
            this._calendarPicker.isOpen() && this.helpDescriptionKey(),
        ];

        const description = descriptions
            .filter((key): key is string => !!key)
            .map((key) =>
                this._translate.instant(key, { format: this._calendarPeriodService.getFormatPlaceholder(this.type()) }),
            )
            .join('\n');

        this._formFieldService.setAriaDescription(description);
    }

    private _setInputValue(date: Date | null) {
        if (!date) {
            this._elementRef.nativeElement.value = '';
            return;
        }
        const parsed = this._calendarPeriodService.parse(this.type(), date, { strict: true });
        this._elementRef.nativeElement.value = this._calendarPeriodService.format(this.type(), parsed) ?? '';
    }

    private _setDatePickerValue(date: Date | null) {
        this._calendarPicker.setDate(date);
    }

    private _setNewDate(newDate: Date | null) {
        if (this._date !== newDate) {
            this._date = newDate;
            this._setDatePickerValue(this._date);
            this._setInputValue(this._date);
            this._onChangeNgModel(this._date);
        }
        this._onTouched?.();
    }

    private _onChangeNgModel(date: Date | null) {
        if (!this._onChangeHandler) {
            return;
        }
        const validDate = date && isValid(date) ? date : null;
        const modelValue = this.getModelValueHandler()(validDate);
        this._onChangeHandler(modelValue);
    }
}

import { DatePipe } from '@angular/common';
import {
    computed,
    DestroyRef,
    Directive,
    effect,
    ElementRef,
    inject,
    Injector,
    ModelSignal,
    OnInit,
    runInInjectionContext,
    signal,
    untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { transformedValue, type ParseResult, type TransformedValueSignal } from '@angular/forms/signals';
import { TranslateService } from '@ngx-translate/core';
import { isValid } from 'date-fns/isValid';
import { FormFieldService } from '../form-field/form-field.service';
import { PuiIconComponent } from '../icons/icon.component';
import { PuiCalendarPickerAnchorDirective } from './calendar-picker-anchor.directive';
import { AllowedViewModesArray } from './calendar/calendar.component';
import { PuiCalendarPeriodValidationService } from './services/calendar-period-validation.service';
import { CalendarPeriodType, DateInput, PuiCalendarPeriodService } from './services/calendar-period.service';

/** The configuration of the picker input by a date, month or year input. */
export interface PuiCalendarPickerInputOptions<TValue extends DateInput> {
    type: CalendarPeriodType;
    helpDescriptionKey: string;
    /** Maps the picked date to the value of the field (e.g. the year as number). Defaults to the date itself. */
    getModelValueHandler?: (date: Date | null) => TValue;
    calendarAllowedViewModes: AllowedViewModesArray;
    /** The value of the date, month or year input (its Signal Forms `value` model). */
    value: ModelSignal<TValue>;
    /** Marks the field as touched (emits the `touch` output of the date, month or year input). */
    touch: () => void;
}

/**
 * The text input of a date, month or year (used as host directive by the date, month and year inputs).
 *
 * The text is parsed when it changes (on blur or enter). A text that is not a date of the expected format, and a date
 * outside of `min` / `max`, are reported as parse errors of the field (`invalidDatePattern`, `minDate`, `maxDate`).
 * @internal
 */
@Directive({
    selector: 'input[puiCalendarPickerInput]',
    providers: [DatePipe],
    host: {
        inputmode: 'numeric',
        '(change)': 'onChange()',
        '(keydown)': 'onKeydown($event)',
        '(focus)': 'updateAriaDescription()',
    },
})
export class PuiCalendarPickerInputDirective implements OnInit {
    private readonly _inputElement = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
    private readonly _injector = inject(Injector);
    private readonly _formFieldService = inject(FormFieldService);
    private readonly _calendarPeriodService = inject(PuiCalendarPeriodService);
    private readonly _datepipe = inject(DatePipe);
    private readonly _translate = inject(TranslateService);
    private readonly _calendarPicker = inject(PuiCalendarPickerAnchorDirective);
    private readonly _validationService = inject(PuiCalendarPeriodValidationService);
    private readonly _destroyRef = inject(DestroyRef);

    private readonly _value = signal<ModelSignal<DateInput> | null>(null);
    private _rawValue: TransformedValueSignal<string> | null = null;
    private _touch: () => void = () => undefined;

    // Configured by the input directives (date, month, year) via `configure`
    readonly type = signal<CalendarPeriodType>('date');

    readonly helpDescriptionKey = signal('Practices.Labels_DatePicker_HelpDescription');

    readonly getModelValueHandler = signal<(date: Date | null) => DateInput>((date) => date);

    /** The date of the value. */
    private readonly _date = computed(() => {
        const value = this._value()?.();
        return value == null ? null : this._calendarPeriodService.parse(this.type(), value, { strict: true });
    });

    constructor() {
        // The value is a formatted text, which a native date input would reject. Removed immediately (not with a host
        // binding), since the value can be written before the first change detection.
        this._inputElement.removeAttribute('type');

        this.updateAriaDescription();

        // Writes the date the user picked in the calendar into the field
        this._calendarPicker.calendarDateChange.subscribe((date) => {
            this._value()?.set(this.getModelValueHandler()(date && isValid(date) ? date : null));
            this._touch();
        });

        // Timeout so the description is not read out, in case focus is shifting to the datepicker overlay
        this._calendarPicker.calendarOpenChange.subscribe(() => setTimeout(() => this.updateAriaDescription()));

        effect(() => {
            const date = this._date();
            untracked(() => this._calendarPicker.setDate(date));
        });

        effect(() => {
            if (this._formFieldService.statusSignal() === 'DISABLED') {
                untracked(() => this._calendarPicker.closeOverlay());
            }
        });
    }

    configure<TValue extends DateInput>(options: PuiCalendarPickerInputOptions<TValue>) {
        this.type.set(options.type);
        this.helpDescriptionKey.set(options.helpDescriptionKey);
        if (options.getModelValueHandler) {
            this.getModelValueHandler.set(options.getModelValueHandler);
        }
        // Only used if `calendarAllowedViewModes` is not bound
        this._calendarPicker.setDefaultCalendarAllowedViewModes(options.calendarAllowedViewModes);

        // The picker only writes values of `getModelValueHandler`, i.e. of the type of the model
        const value = options.value as unknown as ModelSignal<DateInput>;
        this._value.set(value);
        this._touch = options.touch;

        // Created in the injection context of the element, so the parse errors are reported to its `[formField]`
        runInInjectionContext(this._injector, () => {
            const rawValue = transformedValue(value, {
                parse: (text: string) => this._parse(text),
                format: (value: DateInput) => this._format(value),
            });
            this._rawValue = rawValue;

            effect(() => {
                const text = rawValue();
                untracked(() => {
                    if (this._inputElement.value !== text) {
                        this._inputElement.value = text;
                    }
                });
            });
        });
    }

    ngOnInit(): void {
        this._formFieldService.setFocusedPlaceholder(this._calendarPeriodService.getFormatPlaceholder(this.type()));

        this._formFieldService.setReadonlyValueFunction(() => this.getReadOnlyValue());

        this._formFieldService.setIcon({
            component: PuiIconComponent,
            inputs: { name: 'calendar' },
            className: 'p-control-icon-padding',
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

    protected onChange() {
        const rawValue = this._rawValue;
        if (rawValue) {
            rawValue.set(this._inputElement.value.trim());
            // Shows a valid entry in its canonical format (e.g. 1.2.24 as 01.02.2024)
            if (!rawValue.parseErrors().length) {
                rawValue.set(this._format(this._value()?.() ?? null));
            }
        }
        this._touch();
    }

    protected onKeydown(ev: KeyboardEvent) {
        if (ev.code?.startsWith('Key') && !ev.altKey && !ev.ctrlKey) {
            ev.preventDefault();
        } else if (ev.code === 'Enter' || ev.code === 'Space') {
            this._calendarPicker.setDate(this._parseText(this._inputElement.value));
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

    private _parseText(text: string): Date | null {
        const date = this._calendarPeriodService.parse(this.type(), text, { strict: true });
        return date && isValid(date) ? date : null;
    }

    /** Parses the text of the input into the value of the field. */
    private _parse(text: string): ParseResult<DateInput> {
        if (!text) {
            return { value: null };
        }

        const periodType = this.type();
        const date = this._parseText(text);
        if (!date || this._validationService.validateFormat(text, { periodType })) {
            return { value: null, error: this._validationService.invalidFormatError(periodType) };
        }

        const value = this.getModelValueHandler()(date);
        const minMaxError = this._validationService.validateMinMax(date, {
            periodType,
            min: this._calendarPicker.minDate(),
            max: this._calendarPicker.maxDate(),
        });
        return minMaxError ? { value, error: minMaxError } : { value };
    }

    /** Formats the value of the field as the text of the input. */
    private _format(value: DateInput): string {
        if (value == null || value === '') {
            return '';
        }
        const parsed = this._calendarPeriodService.parse(this.type(), value, { strict: true });
        return (parsed && isValid(parsed) && this._calendarPeriodService.format(this.type(), parsed)) || '';
    }
}

import { Injectable, inject } from '@angular/core';
import type { ValidationError } from '@angular/forms/signals';
import { CalendarPeriodType, PuiCalendarPeriodService } from './calendar-period.service';

const fullDateRegexPattern = {
    date: '^\\d{1,2}\\.\\d{1,2}\\.\\d{2,4}$',
    month: '^\\d{1,2}\\.\\d{2,4}$',
    year: '^\\d{2,4}$',
};

/**
 * Validates the text and the date of a date, month or year input. The errors are Signal Forms errors
 * (`invalidDatePattern` with `format`, `minDate` with `min`, `maxDate` with `max`).
 *
 * The errors are plain objects with the details as own properties: parse errors are copied by Signal Forms (which
 * would drop the prototype of a class instance), and the details become the parameters of the validation message.
 */
export type PuiCalendarPeriodValidationError = ValidationError.WithoutFieldTree &
    (
        | { kind: 'invalidDatePattern'; format: string }
        | { kind: 'minDate'; min: string }
        | { kind: 'maxDate'; max: string }
    );

@Injectable({ providedIn: 'root' })
export class PuiCalendarPeriodValidationService {
    private readonly _calendarPeriodService = inject(PuiCalendarPeriodService);

    validateMinMax(
        value: Date | null | undefined,
        config: { periodType: CalendarPeriodType; min?: Date | null; max?: Date | null },
    ): PuiCalendarPeriodValidationError | null {
        if (value) {
            if (config.min && value < config.min) {
                return {
                    kind: 'minDate',
                    min: this._calendarPeriodService.format(config.periodType, config.min) ?? '',
                };
            }
            if (config.max && value > config.max) {
                return {
                    kind: 'maxDate',
                    max: this._calendarPeriodService.format(config.periodType, config.max) ?? '',
                };
            }
        }

        return null;
    }

    /** Returns an error if the text is not empty and not in the format of the period type (e.g. `dd.MM.yyyy`). */
    validateFormat(text: string, config: { periodType: CalendarPeriodType }): PuiCalendarPeriodValidationError | null {
        if (text.length > 0 && !new RegExp(fullDateRegexPattern[config.periodType]).test(text)) {
            return this.invalidFormatError(config.periodType);
        }

        return null;
    }

    /** The error for a text that is not a date of the period type. */
    invalidFormatError(periodType: CalendarPeriodType): PuiCalendarPeriodValidationError {
        return { kind: 'invalidDatePattern', format: this._calendarPeriodService.getFormatPlaceholder(periodType) };
    }
}

import { Directive, inject, input, model, output } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { endOfDay } from 'date-fns/endOfDay';
import { lastDayOfMonth } from 'date-fns/lastDayOfMonth';

import { PuiCalendarPickerAnchorDirective } from './calendar-picker-anchor.directive';
import { PuiCalendarPickerInputDirective } from './calendar-picker-input.directive';

/**
 * A month input with a calendar picker. It is a Signal Forms `FormValueControl<Date | null>`; the value is the first
 * (or, with `endOfMonth`, the last) day of the month.
 *
 * ```html
 * <input puiInput type="month" [formField]="form.month" />
 * ```
 */
@Directive({
    selector: 'input[puiInput][type="month"]',
    hostDirectives: [PuiCalendarPickerAnchorDirective.HOST_DIRECTIVE_FOR_INPUT, PuiCalendarPickerInputDirective],
})
export class PuiMonthInputDirective implements FormValueControl<Date | null> {
    /** If `true`, the value will always be a Date object with the last day of the respective month. */
    readonly endOfMonth = input(false);

    /** The month (the value of the field). */
    readonly value = model<Date | null>(null);

    /** Emits when the user changed the month, which marks the field as touched. */
    readonly touch = output<void>();

    constructor() {
        const picker = inject(PuiCalendarPickerInputDirective, { self: true });

        picker.configure({
            type: 'month',
            calendarAllowedViewModes: ['month', 'year'],
            helpDescriptionKey: 'Practices.Labels_DatePicker_HelpDescription_Month',
            getModelValueHandler: (date) => (this.endOfMonth() && date ? endOfDay(lastDayOfMonth(date)) : date),
            value: this.value,
            touch: () => this.touch.emit(),
        });
    }
}

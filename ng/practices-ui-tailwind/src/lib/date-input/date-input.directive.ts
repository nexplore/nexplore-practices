import { Directive, inject, model, output } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';

import { PuiCalendarPickerAnchorDirective } from './calendar-picker-anchor.directive';
import { PuiCalendarPickerInputDirective } from './calendar-picker-input.directive';

/**
 * A date input with a calendar picker. It is a Signal Forms `FormValueControl<Date | null>`.
 *
 * ```html
 * <input puiInput type="date" [formField]="form.birthDate" />
 * ```
 */
// TODO: Find a way to reuse more code for date-,month-, and year- input directives
@Directive({
    selector: 'input[puiInput][type="date"]',
    hostDirectives: [PuiCalendarPickerAnchorDirective.HOST_DIRECTIVE_FOR_INPUT, PuiCalendarPickerInputDirective],
})
export class PuiDateInputDirective implements FormValueControl<Date | null> {
    /** The date (the value of the field). */
    readonly value = model<Date | null>(null);

    /** Emits when the user changed the date, which marks the field as touched. */
    readonly touch = output<void>();

    constructor() {
        const picker = inject(PuiCalendarPickerInputDirective, { self: true });

        picker.configure({
            type: 'date',
            helpDescriptionKey: 'Practices.Labels_DatePicker_HelpDescription',
            calendarAllowedViewModes: ['date', 'month', 'year'],
            value: this.value,
            touch: () => this.touch.emit(),
        });
    }
}

import { Directive, inject, model, output } from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';

import { PuiCalendarPickerAnchorDirective } from './calendar-picker-anchor.directive';
import { PuiCalendarPickerInputDirective } from './calendar-picker-input.directive';

/**
 * A year input with a calendar picker. It is a Signal Forms `FormValueControl<number | null>`; the value is the year.
 *
 * ```html
 * <input puiInput type="year" [formField]="form.year" />
 * ```
 */
@Directive({
    selector: 'input[puiInput][type="year"]',
    hostDirectives: [PuiCalendarPickerAnchorDirective.HOST_DIRECTIVE_FOR_INPUT, PuiCalendarPickerInputDirective],
})
export class PuiYearInputDirective implements FormValueControl<number | null> {
    /** The year (the value of the field). */
    readonly value = model<number | null>(null);

    /** Emits when the user changed the year, which marks the field as touched. */
    readonly touch = output<void>();

    constructor() {
        const picker = inject(PuiCalendarPickerInputDirective, { self: true });

        picker.configure({
            type: 'year',
            helpDescriptionKey: 'Practices.Labels_DatePicker_HelpDescription_Year',
            getModelValueHandler: (date: Date | null) => (date ? date.getFullYear() : null),
            calendarAllowedViewModes: ['year'],
            value: this.value,
            touch: () => this.touch.emit(),
        });
    }
}

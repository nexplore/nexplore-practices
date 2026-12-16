import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { describe, expect, it } from '@jest/globals';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { disabled, form, FormField, required } from '@angular/forms/signals';
import { PuiFormFieldComponent } from '../form-field/form-field.component';
import { PuiLabelDirective } from '../form-field/label.directive';
import { PuiInputDirective } from '../input/input.directive';
import { PuiCalendarComponent } from './calendar/calendar.component';
import { PuiDateInputDirective } from './date-input.directive';
import { PuiMonthInputDirective } from './month-input.directive';
import { PuiYearInputDirective } from './year-input.directive';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

@Component({
    imports: [
        PuiFormFieldComponent,
        PuiLabelDirective,
        PuiInputDirective,
        PuiDateInputDirective,
        PuiMonthInputDirective,
        PuiYearInputDirective,
        FormField,
    ],
    template: `<pui-form-field id="date">
            <label puiLabel>Date</label>
            <input puiInput type="date" [min]="min" [formField]="dateForm.date" />
        </pui-form-field>
        <pui-form-field id="month">
            <label puiLabel>Month</label>
            <input puiInput type="month" [formField]="dateForm.month" />
        </pui-form-field>
        <pui-form-field id="year">
            <label puiLabel>Year</label>
            <input puiInput type="year" [formField]="dateForm.year" />
        </pui-form-field>`,
})
class DateInputHostComponent {
    readonly min = new Date(2020, 0, 1);
    readonly locked = signal(false);
    readonly model = signal<{ date: Date | null; month: Date | null; year: number | null }>({
        date: new Date(2024, 1, 3),
        month: null,
        year: 2001,
    });
    readonly dateForm = form(this.model, (path) => {
        required(path.date);
        disabled(path.date, () => this.locked());
    });
}

@Component({
    imports: [PuiCalendarComponent, FormField],
    template: `<pui-calendar [formField]="calendarForm.date" />`,
})
class CalendarHostComponent {
    readonly model = signal<{ date: Date | null }>({ date: new Date(2024, 1, 3) });
    readonly calendarForm = form(this.model);
}

async function settle(fixture: ComponentFixture<unknown>) {
    for (let i = 0; i < 3; i++) {
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
    }
}

async function renderDateInput() {
    TestBed.configureTestingModule({});
    const fixture = TestBed.createComponent(DateInputHostComponent);
    await settle(fixture);
    const element = fixture.nativeElement as HTMLElement;
    return {
        fixture,
        host: fixture.componentInstance,
        input: (id = 'date') => element.querySelector(`#${id} input`) as HTMLInputElement,
        errors: (id = 'date') => element.querySelector(`#${id} [id$="-error"]`)?.textContent?.trim() ?? '',
    };
}

function enter(input: HTMLInputElement, text: string) {
    input.value = text;
    input.dispatchEvent(new Event('change'));
}

describe('PuiDateInputDirective', () => {
    it('shows the value of the field as text and writes the entered date to the field', async () => {
        const { fixture, host, input } = await renderDateInput();

        expect(input().hasAttribute('type')).toBe(false);
        expect(input().getAttribute('inputmode')).toBe('numeric');
        expect(input().getAttribute('aria-haspopup')).toBe('dialog');
        expect(input().value).toBe('03.02.2024');

        enter(input(), '24.12.2025');
        expect(host.model().date).toEqual(new Date(2025, 11, 24));
        expect(host.dateForm.date().touched()).toBe(true);

        host.model.update((value) => ({ ...value, date: new Date(2023, 5, 1) }));
        await settle(fixture);
        expect(input().value).toBe('01.06.2023');
    });

    it('reports a text that is not a date as parse error of the field', async () => {
        const { fixture, host, input, errors } = await renderDateInput();

        enter(input(), '24.12.');
        await settle(fixture);

        expect(host.model().date).toBeNull();
        expect(host.dateForm.date().invalid()).toBe(true);
        expect(errors()).toContain('Messages.Validation_InvalidDatePattern');
        // The format is a parameter of the message
        const [error] = host.dateForm.date().errors() as Array<{ kind: string; format?: string }>;
        // Without translations the format is the translation key of the placeholder
        expect([error.kind, error.format]).toEqual(['invalidDatePattern', 'DD.MM.YYYY']);
        expect(input().value).toBe('24.12.');

        enter(input(), '1.1.2024');
        await settle(fixture);
        expect(host.model().date).toEqual(new Date(2024, 0, 1));
        expect(errors()).toBe('');
        // A valid entry is shown in the canonical format
        expect(input().value).toBe('01.01.2024');
    });

    it('reports a date before min as parse error of the field', async () => {
        const { fixture, host, input, errors } = await renderDateInput();

        enter(input(), '31.12.2019');
        await settle(fixture);

        expect(host.model().date).toEqual(new Date(2019, 11, 31));
        expect(errors()).toContain('Messages.Validation_MinDate');
    });

    it('shows the required error when the text is removed', async () => {
        const { fixture, host, input, errors } = await renderDateInput();

        enter(input(), '');
        await settle(fixture);

        expect(host.model().date).toBeNull();
        expect(errors()).toContain('Messages.Validation_Required');
    });

    it('follows the disabled state of the field', async () => {
        const { fixture, host, input } = await renderDateInput();

        host.locked.set(true);
        await settle(fixture);

        expect(input().disabled).toBe(true);
        expect(input('year').disabled).toBe(false);
    });

    it.each([
        ['date', 'DD.MM.YYYY', 'days'],
        ['month', 'MM.YYYY', 'months'],
        ['year', 'YYYY', 'years'],
    ])('describes the %s format before opening and the correct keys while open', async (id, format, units) => {
        const { fixture, input } = await renderDateInput();
        const field = input(id);
        const description = () => document.getElementById(`${field.id}-description`)?.textContent;
        expect(description()).toContain(`Input format: ${format}.`);
        field.dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter', key: 'Enter' }));
        await settle(fixture);
        expect(description()).toContain(`Use the arrow keys to move between ${units}.`);
        expect(description()).not.toContain('Labels_DatePicker');
    });

    it('writes the year as number', async () => {
        const { host, input } = await renderDateInput();
        expect(input('year').value).toBe('2001');

        enter(input('year'), '1999');

        expect(host.model().year).toBe(1999);
    });
});

describe('PuiCalendarComponent', () => {
    it('writes the clicked date to the field, without changing the field for the initial value', async () => {
        TestBed.configureTestingModule({});
        const fixture = TestBed.createComponent(CalendarHostComponent);
        await settle(fixture);
        const { calendarForm, model } = fixture.componentInstance;
        const calendar = (fixture.nativeElement as HTMLElement).querySelector('pui-calendar') as HTMLElement;

        expect(calendarForm.date().dirty()).toBe(false);
        expect(calendar.id).toBeTruthy();
        expect(calendar.getAttribute('tabindex')).toBe('0');
        expect(calendar.getAttribute('aria-labelledby')).toBe(`${calendar.id}-timeperiod`);
        const selectedDay = () => calendar.querySelector('[aria-pressed="true"]')?.textContent?.trim();
        expect(selectedDay()).toBe('3');

        // The first "10" in the view of February 2024 (the view ends with March 10)
        const day = Array.from(calendar.querySelectorAll<HTMLElement>('pui-calendar-item')).find(
            (item) => item.querySelector('span[aria-hidden="true"]')?.textContent?.trim() === '10'
        ) as HTMLElement;
        day.click();
        await settle(fixture);

        expect(model().date).toEqual(new Date(2024, 1, 10));
        expect(selectedDay()).toBe('10');
        expect(calendarForm.date().dirty()).toBe(true);
        expect(calendarForm.date().touched()).toBe(true);
    });
});

import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { describe, expect, it } from '@jest/globals';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { provideTranslateService } from '@ngx-translate/core';
import { PuiFormFieldComponent } from '../form-field/form-field.component';
import { PuiLabelDirective } from '../form-field/label.directive';
import { PuiInputDirective } from '../input/input.directive';
import { PuiCalendarComponent } from './calendar/calendar.component';
import { PuiDateInputDirective } from './date-input.directive';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

@Component({
    imports: [PuiFormFieldComponent, PuiLabelDirective, PuiInputDirective, PuiDateInputDirective, ReactiveFormsModule],
    template: `<pui-form-field [formGroup]="form">
        <label puiLabel>Date</label>
        <input puiInput type="date" formControlName="date" />
    </pui-form-field>`,
})
class DateInputHostComponent {
    readonly form = new FormGroup({ date: new FormControl<Date | null>(new Date(2024, 1, 3)) });
}

@Component({
    imports: [PuiCalendarComponent, ReactiveFormsModule],
    template: `<pui-calendar [formControl]="control" (selectedDateChange)="selected.push($event)" />`,
})
class CalendarHostComponent {
    readonly control = new FormControl<Date | null>(new Date(2024, 1, 3));
    readonly selected: Date[] = [];
}

async function settle(fixture: ComponentFixture<unknown>) {
    for (let i = 0; i < 3; i++) {
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
    }
}

describe('PuiDateInputDirective', () => {
    it('shows the form value as text and writes the typed date to the form', async () => {
        TestBed.configureTestingModule({ providers: [provideTranslateService()] });
        const fixture = TestBed.createComponent(DateInputHostComponent);
        await settle(fixture);
        const input = (fixture.nativeElement as HTMLElement).querySelector('input') as HTMLInputElement;

        expect(input.hasAttribute('type')).toBe(false);
        expect(input.getAttribute('inputmode')).toBe('numeric');
        expect(input.getAttribute('aria-haspopup')).toBe('dialog');
        expect(input.value).toBe('03.02.2024');

        input.value = '24.12.2025';
        input.dispatchEvent(new Event('change'));

        expect(fixture.componentInstance.form.value.date).toEqual(new Date(2025, 11, 24));
    });

    it('follows the disabled state of the control', async () => {
        TestBed.configureTestingModule({ providers: [provideTranslateService()] });
        const fixture = TestBed.createComponent(DateInputHostComponent);
        await settle(fixture);

        fixture.componentInstance.form.disable();
        await settle(fixture);

        expect(((fixture.nativeElement as HTMLElement).querySelector('input') as HTMLInputElement).disabled).toBe(true);
    });
});

describe('PuiCalendarComponent', () => {
    it('selects the clicked date, without reporting a change for the written form value', async () => {
        TestBed.configureTestingModule({ providers: [provideTranslateService()] });
        const fixture = TestBed.createComponent(CalendarHostComponent);
        await settle(fixture);
        const { control, selected } = fixture.componentInstance;
        const calendar = (fixture.nativeElement as HTMLElement).querySelector('pui-calendar') as HTMLElement;

        expect(selected).toEqual([]);
        expect(control.dirty).toBe(false);
        expect(calendar.id).toBeTruthy();
        expect(calendar.getAttribute('tabindex')).toBe('0');
        expect(calendar.getAttribute('aria-labelledby')).toBe(`${calendar.id}-timeperiod`);

        // The first "10" in the view of February 2024 (the view ends with March 10)
        const day = Array.from(calendar.querySelectorAll<HTMLElement>('pui-calendar-item')).find(
            (item) => item.querySelector('span[aria-hidden="true"]')?.textContent?.trim() === '10',
        ) as HTMLElement;
        day.click();
        await settle(fixture);

        expect(control.value).toEqual(new Date(2024, 1, 10));
        expect(selected).toEqual([new Date(2024, 1, 10)]);
    });
});

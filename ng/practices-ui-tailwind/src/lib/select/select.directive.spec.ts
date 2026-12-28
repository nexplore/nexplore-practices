import { setupZoneTestEnv } from 'jest-preset-angular/setup-env/zone';
import { describe, expect, it } from '@jest/globals';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form, FormField, required } from '@angular/forms/signals';
import { PuiFormFieldComponent } from '../form-field/form-field.component';
import { PuiLabelDirective } from '../form-field/label.directive';
import { PuiSelectDirective } from './select.directive';

setupZoneTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

@Component({
    standalone: true,
    imports: [PuiFormFieldComponent, PuiLabelDirective, PuiSelectDirective, FormField],
    template: `<pui-form-field>
        <label puiLabel>Food</label>
        <select puiInput [formField]="foodForm.food">
            <option value=""></option>
            <option value="pizza">Pizza</option>
            <option value="raclette">Raclette</option>
        </select>
    </pui-form-field>`,
})
class FormHostComponent {
    readonly model = signal({ food: 'raclette' });
    readonly foodForm = form(this.model, (path) => required(path.food));
}

describe('PuiSelectDirective', () => {
    it('is a native select connected to the form field', async () => {
        TestBed.configureTestingModule({});
        const fixture = TestBed.createComponent(FormHostComponent);
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        const select = fixture.nativeElement.querySelector('select') as HTMLSelectElement;
        const label = fixture.nativeElement.querySelector('label') as HTMLLabelElement;
        expect(select.classList).toContain('pui-select');
        expect(select.id).toBeTruthy();
        expect(label.htmlFor).toBe(select.id);
        expect(select.required).toBe(true);
        expect(select.getAttribute('aria-invalid')).toBeNull();
        expect(select.getAttribute('aria-describedby')).toContain(`${select.id}-error`);
        expect(select.selectedOptions[0].textContent).toBe('Raclette');

        // Like a browser, which fires input and change when an option is picked
        select.value = select.options[1].value;
        select.dispatchEvent(new Event('input'));
        select.dispatchEvent(new Event('change'));
        expect(fixture.componentInstance.model().food).toBe('pizza');

        fixture.componentInstance.model.set({ food: '' });
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
        expect(select.value).toBe('');
        expect(select.getAttribute('aria-invalid')).toBe('true');
        expect(fixture.nativeElement.textContent).toContain('This field is required.');
    });
});

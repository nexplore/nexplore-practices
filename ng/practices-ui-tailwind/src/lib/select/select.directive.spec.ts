import { setupZoneTestEnv } from 'jest-preset-angular/setup-env/zone';
import { describe, expect, it } from '@jest/globals';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { provideTranslateService } from '@ngx-translate/core';
import { PuiFormFieldComponent } from '../form-field/form-field.component';
import { PuiLabelDirective } from '../form-field/label.directive';
import { PuiTabsComponent } from '../tabs/tabs.component';
import { PuiSelectDirective } from './select.directive';

setupZoneTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

@Component({
    standalone: true,
    imports: [PuiFormFieldComponent, PuiLabelDirective, PuiSelectDirective, ReactiveFormsModule],
    template: `<pui-form-field [formGroup]="form">
        <label puiLabel>Food</label>
        <select puiInput formControlName="food">
            <option [ngValue]="null"></option>
            <option [ngValue]="1">Pizza</option>
            <option [ngValue]="2">Raclette</option>
        </select>
    </pui-form-field>`,
})
class FormHostComponent {
    readonly form = new FormGroup({ food: new FormControl<number | null>(2, Validators.required) });
}

describe('PuiSelectDirective', () => {
    it('is a native select connected to the form field', async () => {
        TestBed.configureTestingModule({ providers: [provideTranslateService()] });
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
        expect(select.getAttribute('aria-describedby')).toContain(`${select.id}-error`);
        expect(select.selectedOptions[0].textContent).toBe('Raclette');

        select.value = select.options[1].value;
        select.dispatchEvent(new Event('change'));
        expect(fixture.componentInstance.form.value.food).toBe(1);
    });
});

@Component({
    standalone: true,
    imports: [PuiTabsComponent],
    template: `<pui-tabs [items]="items" selectedItemId="b" (selectedItemChange)="changes.push($event)" />`,
})
class TabsHostComponent {
    readonly items = [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
    ];
    readonly changes: string[] = [];
}

describe('PuiTabsComponent on small screens', () => {
    it('offers the tabs in a native select', () => {
        const fixture = TestBed.createComponent(TabsHostComponent);
        fixture.detectChanges();

        const select = fixture.nativeElement.querySelector('select.pui-select') as HTMLSelectElement;
        expect(select.value).toBe('b');

        select.value = 'a';
        select.dispatchEvent(new Event('change'));
        expect(fixture.componentInstance.changes).toEqual(['a']);
    });
});

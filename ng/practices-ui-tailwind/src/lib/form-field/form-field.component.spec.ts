import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { describe, expect, it } from '@jest/globals';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { PuiReadonlyDirective } from '@nexplore/practices-ng-forms';
import { provideTranslateService } from '@ngx-translate/core';
import { PuiInputDirective } from '../input/input.directive';
import { PuiFormFieldComponent } from './form-field.component';
import { PuiLabelDirective } from './label.directive';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

@Component({
    imports: [PuiFormFieldComponent, PuiLabelDirective, PuiInputDirective, ReactiveFormsModule, PuiReadonlyDirective],
    template: `<form [formGroup]="form" [puiReadonly]="readonly()">
        <pui-form-field>
            <label puiLabel>{{ label() }}</label>
            <input puiInput formControlName="name" />
        </pui-form-field>
    </form>`,
})
class HostComponent {
    readonly readonly = signal(false);
    readonly label = signal('Name');
    readonly form = new FormGroup({ name: new FormControl<string | null>(null, Validators.required) });
}

async function settle(fixture: ComponentFixture<unknown>) {
    for (let i = 0; i < 3; i++) {
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
    }
}

async function render() {
    TestBed.configureTestingModule({ providers: [provideTranslateService()] });
    const fixture = TestBed.createComponent(HostComponent);
    await settle(fixture);
    const element = fixture.nativeElement as HTMLElement;
    return {
        fixture,
        element,
        input: element.querySelector('input') as HTMLInputElement,
        label: () => element.querySelector('label') as HTMLLabelElement,
    };
}

describe('PuiFormFieldComponent', () => {
    it('connects the label and the input', async () => {
        const { input, label } = await render();

        expect(input.id).toBeTruthy();
        expect(label().htmlFor).toBe(input.id);
        expect(input.required).toBe(true);
        expect(input.getAttribute('aria-describedby')).toBe(`${input.id}-error ${input.id}-description`);
        expect(input.classList).toContain('h-pui-controlsize');
    });

    it('shows the label as placeholder while empty, and above the field with a value', async () => {
        const { fixture, input, label } = await render();
        expect(input.placeholder).toBe('Name');
        expect(label().classList).toContain('opacity-0');

        fixture.componentInstance.form.setValue({ name: 'Ada' });
        await settle(fixture);

        expect(label().classList).toContain('opacity-100');
        expect(label().classList).not.toContain('opacity-0');
    });

    it('follows changes of the label text', async () => {
        const { fixture, input } = await render();

        fixture.componentInstance.label.set('Full name');
        await settle(fixture);

        expect(input.placeholder).toBe('Full name');
    });

    it('shows the validation messages once the input was touched', async () => {
        const { fixture, element, input, label } = await render();
        // hideInvalidIfUntouched is off by default: the required field is marked invalid right away
        expect(input.classList).toContain('border-red');

        fixture.componentInstance.form.controls.name.markAsTouched();
        fixture.componentInstance.form.controls.name.updateValueAndValidity();
        await settle(fixture);

        expect(element.querySelector(`[id="${input.id}-error"]`)?.textContent).toContain(
            'Messages.Validation_Required',
        );
        expect(input.classList).toContain('border-red');
        expect(label().classList).toContain('text-red');
    });

    it('shows the label and the value when readonly', async () => {
        const { fixture, element } = await render();
        fixture.componentInstance.form.setValue({ name: 'Ada' });

        fixture.componentInstance.readonly.set(true);
        await settle(fixture);

        const readonlyDisplay = element.querySelector('pui-readonly-label-value') as HTMLElement;
        expect(readonlyDisplay.querySelector('dt')?.textContent?.trim()).toBe('Name');
        expect(readonlyDisplay.querySelector('dd')?.textContent?.trim()).toBe('Ada');
    });
});

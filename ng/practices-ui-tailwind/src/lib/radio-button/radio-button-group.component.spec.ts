import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { describe, expect, it } from '@jest/globals';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { PuiReadonlyDirective } from '@nexplore/practices-ng-forms';
import { provideTranslateService } from '@ngx-translate/core';
import { PuiRadioButtonGroupComponent } from './radio-button-group.component';
import { PuiRadioButtonComponent } from './radio-button.component';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

@Component({
    imports: [PuiRadioButtonGroupComponent, PuiRadioButtonComponent, ReactiveFormsModule, PuiReadonlyDirective],
    template: `<form [formGroup]="form" [puiReadonly]="readonly()">
        <pui-radio-button-group legend="Food" name="food" formControlName="food">
            <pui-radio-button label="Pizza" [value]="{ id: 1 }" />
            <pui-radio-button label="Raclette" [value]="{ id: 2 }" />
        </pui-radio-button-group>
    </form>`,
})
class HostComponent {
    readonly readonly = signal(false);
    readonly form = new FormGroup({
        food: new FormControl<{ id: number } | null>({ id: 2 }, Validators.required),
    });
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
    return fixture;
}

function radioInputs(fixture: ComponentFixture<HostComponent>) {
    return Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>('input[type="radio"]'));
}

describe('PuiRadioButtonGroupComponent', () => {
    it('checks the radio button of the form value (compared by value) and follows changes', async () => {
        const fixture = await render();
        expect(radioInputs(fixture).map((input) => input.checked)).toEqual([false, true]);
        expect(radioInputs(fixture).map((input) => input.name)).toEqual(['food', 'food']);
        expect(radioInputs(fixture).every((input) => input.required)).toBe(true);

        fixture.componentInstance.form.setValue({ food: { id: 1 } });
        await settle(fixture);

        expect(radioInputs(fixture).map((input) => input.checked)).toEqual([true, false]);
    });

    it('writes the value of the clicked radio button to the form', async () => {
        const fixture = await render();

        radioInputs(fixture)[0].click();
        await settle(fixture);

        expect(fixture.componentInstance.form.value.food).toEqual({ id: 1 });
        expect(fixture.componentInstance.form.controls.food.touched).toBe(true);
    });

    it('follows the disabled state of the control', async () => {
        const fixture = await render();

        fixture.componentInstance.form.disable();
        await settle(fixture);

        expect(radioInputs(fixture).every((input) => input.disabled)).toBe(true);
    });

    it('shows the label of the selected radio button when readonly', async () => {
        const fixture = await render();

        fixture.componentInstance.readonly.set(true);
        await settle(fixture);

        const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
        expect(text).toContain('Raclette');
        expect(text).not.toContain('Pizza');
    });
});

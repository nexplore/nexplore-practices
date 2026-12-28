import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { describe, expect, it } from '@jest/globals';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { disabled, form, FormField, required } from '@angular/forms/signals';
import { PuiReadonlyDirective } from '@nexplore/practices-ng-forms';
import { PuiRadioButtonGroupComponent } from './radio-button-group.component';
import { PuiRadioButtonComponent } from './radio-button.component';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

@Component({
    imports: [PuiRadioButtonGroupComponent, PuiRadioButtonComponent, FormField, PuiReadonlyDirective],
    template: `<div [puiReadonly]="readonly()">
        <pui-radio-button-group legend="Food" [formField]="foodForm.food">
            <pui-radio-button label="Pizza" [value]="{ id: 1 }" />
            <pui-radio-button label="Raclette" [value]="{ id: 2 }" />
        </pui-radio-button-group>
    </div>`,
})
class HostComponent {
    readonly readonly = signal(false);
    readonly locked = signal(false);
    readonly model = signal<{ food: { id: number } | null }>({ food: { id: 2 } });
    readonly foodForm = form(this.model, (path) => {
        required(path.food);
        disabled(path.food, () => this.locked());
    });
}

async function settle(fixture: ComponentFixture<unknown>) {
    for (let i = 0; i < 3; i++) {
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
    }
}

async function render() {
    TestBed.configureTestingModule({});
    const fixture = TestBed.createComponent(HostComponent);
    await settle(fixture);
    return fixture;
}

function radioInputs(fixture: ComponentFixture<HostComponent>) {
    return Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>('input[type="radio"]'));
}

describe('PuiRadioButtonGroupComponent', () => {
    it('shares the group name and accessible error description across projected choices', async () => {
        const fixture = await render();
        const [first, second] = radioInputs(fixture);
        expect(first.name).toBeTruthy();
        expect(second.name).toBe(first.name);
        const error: HTMLElement = fixture.nativeElement.querySelector('pui-radio-button-group [id$="-error"]');
        expect(error.id).toBe(first.name + '-error');
        expect(first.getAttribute('aria-describedby')).toBe(error.id);
        expect(second.getAttribute('aria-describedby')).toBe(error.id);
    });

    it('checks the radio button of the field value (compared by value) and follows changes', async () => {
        const fixture = await render();
        const [first, second] = radioInputs(fixture);
        expect([first.checked, second.checked]).toEqual([false, true]);
        expect(first.name).toBeTruthy();
        expect(second.name).toBe(first.name);
        expect(radioInputs(fixture).every((input) => input.required)).toBe(true);

        fixture.componentInstance.model.set({ food: { id: 1 } });
        await settle(fixture);

        expect(radioInputs(fixture).map((input) => input.checked)).toEqual([true, false]);
    });

    it('writes the value of the clicked radio button to the field', async () => {
        const fixture = await render();

        radioInputs(fixture)[0].click();
        await settle(fixture);

        expect(fixture.componentInstance.model().food).toEqual({ id: 1 });
        expect(fixture.componentInstance.foodForm.food().touched()).toBe(true);
    });

    it('follows the disabled state of the field', async () => {
        const fixture = await render();

        fixture.componentInstance.locked.set(true);
        await settle(fixture);

        expect(radioInputs(fixture).every((input) => input.disabled)).toBe(true);
    });

    it('shows the required error once nothing is selected', async () => {
        const fixture = await render();
        const choices = radioInputs(fixture);
        expect(choices.some((input) => input.hasAttribute('aria-invalid'))).toBe(false);

        fixture.componentInstance.model.set({ food: null });
        await settle(fixture);

        expect((fixture.nativeElement as HTMLElement).textContent).toContain('This field is required.');
        expect(choices.map((input) => input.getAttribute('aria-invalid'))).toEqual(['true', 'true']);

        choices[0].click();
        await settle(fixture);
        expect(choices.some((input) => input.hasAttribute('aria-invalid'))).toBe(false);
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

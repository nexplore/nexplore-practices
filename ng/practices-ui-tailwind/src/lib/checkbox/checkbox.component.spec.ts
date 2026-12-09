import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { describe, expect, it } from '@jest/globals';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { PuiReadonlyDirective } from '@nexplore/practices-ng-forms';
import { provideTranslateService } from '@ngx-translate/core';
import { FORM_CONFIG } from '../form/form.config';
import { PuiCheckboxGroupComponent } from './checkbox-group.component';
import { PuiCheckboxComponent } from './checkbox.component';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

@Component({
    imports: [PuiCheckboxComponent, PuiCheckboxGroupComponent, ReactiveFormsModule, PuiReadonlyDirective],
    template: `<form [formGroup]="form" [puiReadonly]="readonly()">
        <pui-checkbox label="Single" formControlName="single" />
        <pui-checkbox-group legend="Group">
            <pui-checkbox label="First" formControlName="first" />
            <pui-checkbox label="Second" formControlName="second" />
        </pui-checkbox-group>
    </form>`,
})
class HostComponent {
    readonly readonly = signal(false);
    readonly form = new FormGroup({
        single: new FormControl<boolean | null>(true),
        first: new FormControl<boolean | null>(false, Validators.requiredTrue),
        second: new FormControl<boolean | null>(true),
    });
}

async function render(config: { hideInvalidIfUntouched?: boolean } = {}) {
    TestBed.configureTestingModule({
        providers: [provideTranslateService(), { provide: FORM_CONFIG, useValue: config }],
    });
    const fixture = TestBed.createComponent(HostComponent);
    await settle(fixture);
    return fixture;
}

/** The form field service publishes the control with a delay, so wait for timers and the rendering. */
async function settle(fixture: ComponentFixture<unknown>) {
    for (let i = 0; i < 3; i++) {
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
    }
}

function checkboxInputs(fixture: ComponentFixture<HostComponent>) {
    return Array.from(
        (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>('input[type="checkbox"]'),
    );
}

describe('PuiCheckboxComponent', () => {
    it('shows the form values and follows changes of them', async () => {
        const fixture = await render();
        expect(checkboxInputs(fixture).map((input) => input.checked)).toEqual([true, false, true]);

        fixture.componentInstance.form.patchValue({ single: false, first: true });
        await settle(fixture);

        expect(checkboxInputs(fixture).map((input) => input.checked)).toEqual([false, true, true]);
    });

    it('writes the checked state to the form when clicked and marks the control as touched', async () => {
        const fixture = await render();
        const form = fixture.componentInstance.form;

        checkboxInputs(fixture)[0].click();
        await settle(fixture);

        expect(form.value.single).toBe(false);
        expect(form.controls.single.touched).toBe(true);
    });

    it('follows the disabled state of the control', async () => {
        const fixture = await render();

        fixture.componentInstance.form.controls.single.disable();
        await settle(fixture);

        expect(checkboxInputs(fixture)[0].disabled).toBe(true);
    });

    it('shows the validation messages of the group once a checkbox of the group was touched', async () => {
        const fixture = await render({ hideInvalidIfUntouched: true });
        const group = (fixture.nativeElement as HTMLElement).querySelector('pui-checkbox-group') as HTMLElement;
        expect(group.textContent).not.toContain('Messages.Validation_Required');

        // Checking and unchecking the second checkbox touches all checkboxes of the group
        checkboxInputs(fixture)[2].click();
        await settle(fixture);

        expect(fixture.componentInstance.form.controls.first.touched).toBe(true);
        expect(group.textContent).toContain('Messages.Validation_Required');
    });

    it('shows the labels of the checked checkboxes when readonly', async () => {
        const fixture = await render();

        fixture.componentInstance.readonly.set(true);
        await settle(fixture);

        const text = (fixture.nativeElement as HTMLElement).textContent?.replace(/\s+/g, ' ') ?? '';
        expect(text).toContain('Practices.Labels_Input_CheckboxYes');
        // label and value are separate elements
        expect(text).toMatch(/Group\s*Second/);
        expect(text).not.toContain('First');
    });
});

import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { describe, expect, it } from '@jest/globals';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { disabled, form, FormField, validate } from '@angular/forms/signals';
import { PuiReadonlyDirective } from '@nexplore/practices-ng-forms';
import { provideTranslateService } from '@ngx-translate/core';
import { providePuiFormConfig } from '../form/form.config';
import { PuiCheckboxGroupComponent } from './checkbox-group.component';
import { PuiCheckboxComponent } from './checkbox.component';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

@Component({
    imports: [PuiCheckboxComponent, PuiCheckboxGroupComponent, FormField, PuiReadonlyDirective],
    template: `<div [puiReadonly]="readonly()">
        <pui-checkbox label="Single" [formField]="checkboxForm.single" />
        <pui-checkbox-group legend="Group">
            <pui-checkbox label="First" [formField]="checkboxForm.first" />
            <pui-checkbox label="Second" [formField]="checkboxForm.second" />
        </pui-checkbox-group>
    </div>`,
})
class HostComponent {
    readonly readonly = signal(false);
    readonly locked = signal(false);
    readonly model = signal({ single: true, first: false, second: true });
    readonly checkboxForm = form(this.model, (path) => {
        disabled(path.single, () => this.locked());
        validate(path.first, ({ value }) => (value() ? undefined : { kind: 'required' }));
    });
}

async function render(config: { hideInvalidIfUntouched?: boolean } = {}) {
    TestBed.configureTestingModule({
        providers: [provideTranslateService(), providePuiFormConfig(config)],
    });
    const fixture = TestBed.createComponent(HostComponent);
    await settle(fixture);
    return fixture;
}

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
    it('shows the values of the fields and follows changes of them', async () => {
        const fixture = await render();
        expect(checkboxInputs(fixture).map((input) => input.checked)).toEqual([true, false, true]);

        fixture.componentInstance.model.update((value) => ({ ...value, single: false, first: true }));
        await settle(fixture);

        expect(checkboxInputs(fixture).map((input) => input.checked)).toEqual([false, true, true]);
    });

    it('writes the checked state to the field when clicked and marks the field as touched', async () => {
        const fixture = await render();
        const host = fixture.componentInstance;

        checkboxInputs(fixture)[0].click();
        await settle(fixture);

        expect(host.model().single).toBe(false);
        expect(host.checkboxForm.single().touched()).toBe(true);
    });

    it('follows the disabled state of the field', async () => {
        const fixture = await render();

        fixture.componentInstance.locked.set(true);
        await settle(fixture);

        expect(checkboxInputs(fixture)[0].disabled).toBe(true);
        expect(checkboxInputs(fixture)[1].disabled).toBe(false);
    });

    it('shows the validation messages of the group once a checkbox of the group was touched', async () => {
        const fixture = await render({ hideInvalidIfUntouched: true });
        const group = (fixture.nativeElement as HTMLElement).querySelector('pui-checkbox-group') as HTMLElement;
        expect(group.textContent).not.toContain('Messages.Validation_Required');

        // Clicking the second checkbox touches all checkboxes of the group
        checkboxInputs(fixture)[2].click();
        await settle(fixture);

        expect(fixture.componentInstance.checkboxForm.first().touched()).toBe(true);
        expect(group.textContent).toContain('Messages.Validation_Required');

        checkboxInputs(fixture)[1].click();
        await settle(fixture);
        expect(group.textContent).not.toContain('Messages.Validation_Required');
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

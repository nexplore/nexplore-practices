import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { describe, expect, it } from '@jest/globals';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { disabled, form, FormField, validate } from '@angular/forms/signals';
import { PuiReadonlyDirective } from '@nexplore/practices-ng-forms';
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
        providers: [providePuiFormConfig(config)],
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
        (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>('input[type="checkbox"]')
    );
}

describe('PuiCheckboxComponent', () => {
    it('links grouped checkboxes to their shared error description and keeps standalone errors separate', async () => {
        const fixture = await render();
        const [single, first, second] = checkboxInputs(fixture);
        const group: HTMLElement = fixture.nativeElement.querySelector('pui-checkbox-group');
        const error = group.querySelector('[id$="-error"]');
        expect(error?.id).toBeTruthy();
        expect(first.getAttribute('aria-describedby')).toBe(error?.id);
        expect(second.getAttribute('aria-describedby')).toBe(error?.id);
        expect(single.getAttribute('aria-describedby')).not.toBe(error?.id);
    });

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
        const [, first, second] = checkboxInputs(fixture);
        expect(group.textContent).not.toContain('This field is required.');
        expect(first.hasAttribute('aria-invalid')).toBe(false);

        // Clicking the second checkbox touches all checkboxes of the group
        second.click();
        await settle(fixture);

        expect(fixture.componentInstance.checkboxForm.first().touched()).toBe(true);
        expect(group.textContent).toContain('This field is required.');
        expect(first.getAttribute('aria-invalid')).toBe('true');
        expect(second.hasAttribute('aria-invalid')).toBe(false);

        first.click();
        await settle(fixture);
        expect(group.textContent).not.toContain('This field is required.');
        expect(first.hasAttribute('aria-invalid')).toBe(false);
    });

    it('shows the labels of the checked checkboxes when readonly', async () => {
        const fixture = await render();

        fixture.componentInstance.readonly.set(true);
        await settle(fixture);

        const text = (fixture.nativeElement as HTMLElement).textContent?.replace(/\s+/g, ' ') ?? '';
        expect(text).toContain('Selected');
        // label and value are separate elements
        expect(text).toMatch(/Group\s*Second/);
        expect(text).not.toContain('First');
    });

    it('supports size, inline, title, tabIndex, and indeterminate inputs', async () => {
        @Component({
            imports: [PuiCheckboxComponent],
            template: `<pui-checkbox
                [checked]="checked()"
                (checkedChange)="checked.set($event)"
                [inline]="true"
                [size]="20"
                title="Select item"
                [tabIndex]="-1"
                [indeterminate]="indeterminate()"
            />`,
        })
        class InlineHostComponent {
            readonly checked = signal(false);
            readonly indeterminate = signal(true);
        }

        TestBed.configureTestingModule({});
        const fixture = TestBed.createComponent(InlineHostComponent);
        await settle(fixture);

        const hostEl = (fixture.nativeElement as HTMLElement).querySelector('pui-checkbox') as HTMLElement;
        const input = hostEl.querySelector('input[type="checkbox"]') as HTMLInputElement;
        const label = hostEl.querySelector('label') as HTMLLabelElement;
        const box = label.firstElementChild as HTMLElement;

        expect(hostEl.getAttribute('title')).toBe('Select item');
        expect(input.getAttribute('aria-label')).toBe('Select item');
        expect(input.getAttribute('tabindex')).toBe('-1');
        expect(input.hasAttribute('aria-describedby')).toBe(false);
        expect(input.indeterminate).toBe(true);
        expect(label.classList).not.toContain('mr-9');
        expect(box.style.width).toBe('20px');
        expect(box.style.height).toBe('20px');
        expect(hostEl.querySelector('[id$="-error"]')).toBeNull();

        input.click();
        await settle(fixture);
        expect(fixture.componentInstance.checked()).toBe(true);
    });
});

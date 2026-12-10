import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { describe, expect, it } from '@jest/globals';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { disabled, form, FormField, minLength, required, validate } from '@angular/forms/signals';
import { PuiReadonlyDirective } from '@nexplore/practices-ng-forms';
import { provideTranslateService } from '@ngx-translate/core';
import { providePuiFormConfig } from '../form/form.config';
import { PuiInputDirective } from '../input/input.directive';
import { PuiFormFieldComponent } from './form-field.component';
import { PuiLabelDirective } from './label.directive';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

@Component({
    imports: [PuiFormFieldComponent, PuiLabelDirective, PuiInputDirective, FormField, PuiReadonlyDirective],
    template: `<div [puiReadonly]="readonly()">
        <pui-form-field id="name">
            <label puiLabel>{{ label() }}</label>
            <input puiInput [formField]="personForm.name" />
        </pui-form-field>
        <pui-form-field id="nickname">
            <label puiLabel>Nickname</label>
            <input puiInput [formField]="personForm.nickname" />
        </pui-form-field>
    </div>`,
})
class HostComponent {
    readonly readonly = signal(false);
    readonly locked = signal(false);
    readonly label = signal('Name');
    readonly model = signal({ name: '', nickname: '' });
    readonly personForm = form(this.model, (path) => {
        required(path.name);
        minLength(path.name, 3);
        disabled(path.name, () => this.locked());
        validate(path.nickname, ({ value }) =>
            value() === 'bob' ? { kind: 'notBob', message: 'Bob is taken' } : undefined,
        );
    });
}

async function settle(fixture: ComponentFixture<unknown>) {
    for (let i = 0; i < 3; i++) {
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
    }
}

async function render(config: { hideInvalidIfUntouched?: boolean } = {}) {
    TestBed.configureTestingModule({ providers: [provideTranslateService(), providePuiFormConfig(config)] });
    const fixture = TestBed.createComponent(HostComponent);
    await settle(fixture);
    const element = fixture.nativeElement as HTMLElement;
    const field = (id: string) => element.querySelector(`#${id}`) as HTMLElement;
    return {
        fixture,
        host: fixture.componentInstance,
        element,
        input: field('name').querySelector('input') as HTMLInputElement,
        label: () => field('name').querySelector('label') as HTMLLabelElement,
        errors: (id = 'name') => field(id).querySelector('[id$="-error"]')?.textContent?.trim() ?? '',
        optional: (id: string) => field(id).textContent?.includes('Practices.Labels_Optional'),
    };
}

function type(input: HTMLInputElement, text: string) {
    input.value = text;
    input.dispatchEvent(new Event('input'));
}

describe('PuiFormFieldComponent', () => {
    it('connects the label and the input and marks only optional fields', async () => {
        const { input, label, optional } = await render();

        expect(input.id).toBeTruthy();
        expect(label().htmlFor).toBe(input.id);
        expect(input.required).toBe(true);
        expect(input.getAttribute('aria-describedby')).toBe(`${input.id}-error ${input.id}-description`);
        expect(input.classList).toContain('h-control');
        expect(optional('name')).toBe(false);
        expect(optional('nickname')).toBe(true);
    });

    it('writes what the user types to the field and shows field values', async () => {
        const { fixture, host, input } = await render();

        type(input, 'Ada');
        expect(host.model().name).toBe('Ada');

        host.model.update((value) => ({ ...value, name: 'Grace' }));
        await settle(fixture);
        expect(input.value).toBe('Grace');
    });

    it('shows the label as placeholder while empty, and above the field with a value', async () => {
        const { fixture, host, input, label } = await render();
        expect(input.placeholder).toBe('Name');
        expect(label().classList).toContain('opacity-0');

        host.model.update((value) => ({ ...value, name: 'Ada' }));
        await settle(fixture);

        expect(label().classList).toContain('opacity-100');
        expect(label().classList).not.toContain('opacity-0');
    });

    it('follows changes of the label text', async () => {
        const { fixture, host, input } = await render();

        host.label.set('Full name');
        await settle(fixture);

        expect(input.placeholder).toBe('Full name');
    });

    it('shows the validation messages of the field', async () => {
        const { fixture, input, label, errors } = await render();
        // hideInvalidIfUntouched is off by default: the required field is marked invalid right away
        expect(input.classList).toContain('border-destructive');
        expect(label().classList).toContain('text-destructive');
        expect(errors()).toContain('Messages.Validation_Required');

        type(input, 'Al');
        await settle(fixture);
        expect(errors()).toContain('Messages.Validation_Minlength');
        expect(errors()).not.toContain('Messages.Validation_Required');

        type(input, 'Alan');
        await settle(fixture);
        expect(errors()).toBe('');
        expect(input.classList).not.toContain('border-destructive');
    });

    it('shows the message of an error that has one', async () => {
        const { fixture, element, errors } = await render();
        const nickname = element.querySelector('#nickname input') as HTMLInputElement;

        type(nickname, 'bob');
        await settle(fixture);

        expect(errors('nickname')).toBe('Bob is taken');
    });

    it('hides the validation messages until the field was touched with hideInvalidIfUntouched', async () => {
        const { fixture, input, errors } = await render({ hideInvalidIfUntouched: true });
        expect(errors()).toBe('');
        expect(input.classList).not.toContain('border-destructive');

        input.dispatchEvent(new Event('blur'));
        await settle(fixture);

        expect(errors()).toContain('Messages.Validation_Required');
        expect(input.classList).toContain('border-destructive');
    });

    it('follows the disabled state of the field', async () => {
        const { fixture, host, input, errors } = await render();

        host.locked.set(true);
        await settle(fixture);

        expect(input.disabled).toBe(true);
        // a disabled field is not validated
        expect(errors()).toBe('');
    });

    it('shows the label and the value when readonly', async () => {
        const { fixture, host, element } = await render();
        host.model.update((value) => ({ ...value, name: 'Ada' }));

        host.readonly.set(true);
        await settle(fixture);

        const readonlyDisplay = element.querySelector('#name pui-readonly-label-value') as HTMLElement;
        expect(readonlyDisplay.querySelector('dt')?.textContent?.trim()).toBe('Name');
        expect(readonlyDisplay.querySelector('dd')?.textContent?.trim()).toBe('Ada');
    });
});

import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { describe, expect, it } from '@jest/globals';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { disabled, form, FormField, minLength, required, validate } from '@angular/forms/signals';
import { PuiReadonlyDirective } from '@nexplore/practices-ng-forms';
import { providePracticesTailwind } from '../../foundation';
import { FormConfig, PuiFormFieldLabelPlacement } from '../form/form.config';
import { PuiInputDirective } from '../input/input.directive';
import { PuiComboboxComponent } from '../combobox/combobox.component';
import { PuiFormFieldComponent } from './form-field.component';
import { PuiLabelDirective } from './label.directive';
import { PuiNoticeDirective } from './notice.directive';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

@Component({
    imports: [PuiFormFieldComponent, PuiComboboxComponent, PuiLabelDirective],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<pui-form-field>
        <label puiLabel>Food</label>
        <pui-combobox [items]="foods" />
    </pui-form-field>`,
})
class ComboboxFieldComponent {
    readonly foods = ['Pizza', 'Fondue'];
}

it('places the combobox between its label and validation messages', async () => {
    TestBed.configureTestingModule({ providers: [providePracticesTailwind()] });
    const fixture = TestBed.createComponent(ComboboxFieldComponent);
    await settle(fixture);
    const host: HTMLElement = fixture.nativeElement;
    expect(
        Array.from(host.querySelectorAll('label, pui-combobox, [id$="-error"]'), (element) => element.localName)
    ).toEqual(['label', 'pui-combobox', 'div']);
});

@Component({
    imports: [
        PuiFormFieldComponent,
        PuiLabelDirective,
        PuiInputDirective,
        PuiNoticeDirective,
        FormField,
        PuiReadonlyDirective,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<div [puiReadonly]="readonly()">
        <pui-form-field id="name" [labelPlacement]="labelPlacement()" [showOptionalBadge]="showOptionalBadge()">
            <label puiLabel>{{ label() }}</label>
            <input puiInput [formField]="personForm.name" />
        </pui-form-field>
        <span id="profile-help">Public profile</span>
        <pui-form-field id="nickname" [labelPlacement]="labelPlacement()" [showOptionalBadge]="showOptionalBadge()">
            <label puiLabel>Nickname</label>
            <input puiInput aria-describedby="profile-help" [formField]="personForm.nickname" />
            <p puiNotice>{{ notice() }}</p>
        </pui-form-field>
    </div>`,
})
class HostComponent {
    readonly readonly = signal(false);
    readonly locked = signal(false);
    readonly label = signal('Name');
    readonly notice = signal('Use a short name.');
    readonly labelPlacement = signal<PuiFormFieldLabelPlacement | undefined>(undefined);
    readonly showOptionalBadge = signal<boolean | undefined>(undefined);
    readonly model = signal({ name: '', nickname: '' });
    readonly personForm = form(this.model, (path) => {
        required(path.name);
        minLength(path.name, 3);
        disabled(path.name, () => this.locked());
        validate(path.nickname, ({ value }) =>
            value() === 'bob' ? { kind: 'notBob', message: 'Bob is taken' } : undefined
        );
    });
}

async function settle(fixture: ComponentFixture<unknown>) {
    for (let i = 0; i < 3; i++) {
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
    }
}

async function render(forms: FormConfig = {}) {
    TestBed.configureTestingModule({ providers: [providePracticesTailwind({ forms })] });
    const fixture = TestBed.createComponent(HostComponent);
    await settle(fixture);
    const element = fixture.nativeElement as HTMLElement;
    const field = (id: string) => element.querySelector(`#${id}`) as HTMLElement;
    return {
        fixture,
        host: fixture.componentInstance,
        element,
        field,
        input: field('name').querySelector('input') as HTMLInputElement,
        label: () => field('name').querySelector('label') as HTMLLabelElement,
        errors: (id = 'name') => field(id).querySelector('[id$="-error"]')?.textContent?.trim() ?? '',
        optional: (id: string) => !!field(id).querySelector('.pui-form-field__optional'),
    };
}

function type(input: HTMLInputElement, text: string) {
    input.value = text;
    input.dispatchEvent(new Event('input'));
}

describe('PuiFormFieldComponent', () => {
    it('describes the control with the visible notice, caller help and validation messages', async () => {
        const { fixture, host, field } = await render();
        const nickname = field('nickname').querySelector('input') as HTMLInputElement;
        const ids = nickname.getAttribute('aria-describedby')?.split(' ') ?? [];
        expect(ids).toEqual(['profile-help', `${nickname.id}-error`, `${nickname.id}-description`]);
        const description = document.getElementById(ids[2]);
        expect(description?.querySelector('.pui-notice')).toBe(field('nickname').querySelector('.pui-notice'));
        expect(description?.textContent).toContain('Use a short name.');
        host.notice.set('This name is shown on your profile.');
        type(nickname, 'bob');
        await settle(fixture);
        expect(description?.textContent).toContain('This name is shown on your profile.');
        expect(document.getElementById(ids[1])?.textContent).toContain('Bob is taken');
    });

    it('scopes floating labels to the state of their own field', async () => {
        const { fixture, host, field, label } = await render({ labelPlacement: 'floating' });
        host.model.set({ name: 'Alice', nickname: '' });
        await settle(fixture);
        expect(label().getAttribute('data-state')).toBe('visible');
        expect(field('nickname').querySelector('label')?.getAttribute('data-state')).toBe('hidden');
    });

    it('tracks the filled state on edits and model resets', async () => {
        const { fixture, input, host } = await render();
        const control = input.closest('.pui-form-field__control');
        expect(control?.getAttribute('data-filled')).toBe('false');
        type(input, 'Bern');
        await settle(fixture);
        expect(control?.getAttribute('data-filled')).toBe('true');
        host.model.set({ name: '', nickname: '' });
        await settle(fixture);
        expect(control?.getAttribute('data-filled')).toBe('false');
    });

    it('defaults to stacked label placement with visible label and no optional badge', async () => {
        const { field, input, label, optional } = await render();

        expect(input.id).toBeTruthy();
        expect(label().htmlFor).toBe(input.id);
        expect(field('name').getAttribute('data-label-placement')).toBe('stacked');
        expect(label().getAttribute('data-placement')).toBe('stacked');
        expect(label().getAttribute('data-state')).toBe('visible');
        expect(input.placeholder.trim()).toBe('');
        expect(input.required).toBe(true);
        expect(input.getAttribute('aria-describedby')).toBe(`${input.id}-error ${input.id}-description`);
        expect(input.classList).toContain('pui-input');
        expect(optional('name')).toBe(false);
        expect(optional('nickname')).toBe(false);
    });

    it('supports opt-in optional badge in stacked mode', async () => {
        const { fixture, host, optional, field } = await render();
        host.showOptionalBadge.set(true);
        await settle(fixture);

        expect(optional('name')).toBe(false);
        expect(optional('nickname')).toBe(true);
        expect(field('nickname').querySelector('.pui-form-field__optional')?.textContent?.trim()).toBe('optional');
    });

    it('supports floating label placement and optional badge via global providePracticesTailwind({ forms })', async () => {
        const { fixture, host, field, input, label, optional } = await render({
            labelPlacement: 'floating',
        });

        expect(field('name').getAttribute('data-label-placement')).toBe('floating');
        expect(label().getAttribute('data-placement')).toBe('floating');
        expect(input.placeholder).toBe('Name');
        expect(label().getAttribute('data-state')).toBe('hidden');
        expect(optional('name')).toBe(false);
        expect(optional('nickname')).toBe(true);

        host.model.update((value) => ({ ...value, name: 'Ada' }));
        await settle(fixture);

        expect(label().getAttribute('data-state')).toBe('visible');
    });

    it('follows dynamic label text updates in floating mode', async () => {
        const { fixture, host, input } = await render({ labelPlacement: 'floating' });

        host.label.set('Full name');
        await settle(fixture);

        expect(input.placeholder).toBe('Full name');
    });

    it('writes what the user types to the field and shows field values', async () => {
        const { fixture, host, input } = await render();

        type(input, 'Ada');
        expect(host.model().name).toBe('Ada');

        host.model.update((value) => ({ ...value, name: 'Grace' }));
        await settle(fixture);
        expect(input.value).toBe('Grace');
    });

    it('shows the validation messages of the field', async () => {
        const { fixture, input, label, errors } = await render();
        expect(input.getAttribute('data-invalid')).toBe('true');
        expect(label().getAttribute('data-invalid')).toBe('true');
        expect(errors()).toContain('This field is required.');

        type(input, 'Al');
        await settle(fixture);
        expect(errors()).toContain('Enter at least 3 characters.');
        expect(errors()).not.toContain('This field is required.');

        type(input, 'Alan');
        await settle(fixture);
        expect(errors()).toBe('');
        expect(input.getAttribute('data-invalid')).toBeNull();
        expect(input.getAttribute('aria-invalid')).toBeNull();
    });

    it('refreshes a visible error when the application supplies a translated label', async () => {
        const labels = signal<Record<string, string>>({});
        TestBed.configureTestingModule({ providers: [providePracticesTailwind({ labels })] });
        const fixture = TestBed.createComponent(HostComponent);
        await settle(fixture);
        const error = fixture.nativeElement.querySelector('#name [id$="-error"]') as HTMLElement;
        expect(error.textContent).toContain('This field is required.');
        labels.set({ 'Messages.Validation_Required': 'Please enter a name.' });
        await settle(fixture);
        expect(error.textContent?.trim()).toBe('Please enter a name.');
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
        expect(input.getAttribute('data-invalid')).toBeNull();
        expect(input.getAttribute('aria-invalid')).toBeNull();

        input.dispatchEvent(new Event('blur'));
        await settle(fixture);

        expect(errors()).toContain('This field is required.');
        expect(input.getAttribute('data-invalid')).toBe('true');
        expect(input.getAttribute('aria-invalid')).toBe('true');
    });

    it('follows the disabled state of the field', async () => {
        const { fixture, host, input, errors } = await render();

        host.locked.set(true);
        await settle(fixture);

        expect(input.disabled).toBe(true);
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

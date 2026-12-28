import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, Validators } from '@angular/forms';
import { FormField } from '@angular/forms/signals';
import { formGroup as reactiveFormGroup } from '@nexplore/practices-ng-forms';
import { formGroup as signalFormGroup, SignalFormBuilder } from '../src/index';
import { recordParity } from './parity-report';

const validation = { name: [Validators.required], age: [] };

@Component({
    selector: 'pui-test-reactive-host',
    imports: [ReactiveFormsModule],
    template: `<input id="name" [formControl]="form.controls.name" /><input
            id="age"
            type="number"
            [formControl]="form.controls.age"
        />`,
})
class ReactiveHostComponent {
    readonly form = reactiveFormGroup
        .withBuilder(({ control }) => ({ name: control('initial', { nonNullable: true }), age: control(1) }))
        .withValidation(validation);
}

@Component({
    selector: 'pui-test-signal-host',
    imports: [FormField],
    template: `<input id="name" [formField]="form.controls.name.field" /><input
            id="age"
            type="number"
            [formField]="form.controls.age.field"
        />`,
})
class SignalHostComponent {
    readonly form = signalFormGroup
        .withBuilder(({ control }) => ({ name: control('initial', { nonNullable: true }), age: control(1) }))
        .withValidation(validation);
}

async function drive(fixture: ComponentFixture<ReactiveHostComponent | SignalHostComponent>) {
    const form = fixture.componentInstance.form;
    const el = fixture.nativeElement as HTMLElement;
    const name = el.querySelector<HTMLInputElement>('#name');
    const age = el.querySelector<HTMLInputElement>('#age');
    if (!name || !age) throw new Error('Expected both native input bindings');
    const settle = async () => {
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
    };
    const snap = () => ({
        view: name.value,
        model: form.controls.name.value,
        dirty: form.controls.name.dirty,
        touched: form.controls.name.touched,
        valid: form.controls.name.valid,
        disabled: name.disabled,
    });

    await settle();
    const steps: Record<string, unknown> = { initial: snap() };

    name.value = 'typed';
    name.dispatchEvent(new Event('input'));
    await settle();
    steps['input'] = snap();

    form.controls.name.setValue('from-model');
    await settle();
    steps['modelToView'] = snap();

    name.dispatchEvent(new Event('blur'));
    await settle();
    steps['blur'] = snap();

    name.value = '';
    name.dispatchEvent(new Event('input'));
    await settle();
    steps['cleared'] = snap();

    form.controls.name.disable();
    await settle();
    const { dirty, touched, ...disabledSnapshot } = snap();
    steps['disabled'] = disabledSnapshot;
    const disabledFlags = { dirty, touched };
    form.controls.name.enable();
    await settle();
    steps['enabled'] = snap();

    age.value = '42';
    age.dispatchEvent(new Event('input'));
    await settle();
    steps['number'] = { model: form.controls.age.value, type: typeof form.controls.age.value };

    return JSON.parse(JSON.stringify({ steps, disabledFlags }));
}

describe('template binding parity ([formControl] vs [formField])', () => {
    it('binds required and blur rules of a group inserted after form creation', async () => {
        @Component({
            changeDetection: ChangeDetectionStrategy.OnPush,
            imports: [FormField],
            template: `<input [formField]="name.field" />`,
        })
        class DynamicHost {
            readonly builder = new SignalFormBuilder();
            readonly item = this.builder.group({
                name: this.builder.control('', {
                    nonNullable: true,
                    updateOn: 'blur',
                    validators: Validators.required,
                }),
            });
            readonly form = signalFormGroup.withBuilder(({ array }) => ({ people: array<typeof this.item>([]) }));
            constructor() {
                this.form.controls.people.insert(0, this.item);
            }
            get name() {
                const person = this.form.controls.people.at(0);
                if (!person) throw new Error('Expected the inserted group to be available for binding');
                return person.controls.name;
            }
        }
        const fixture = TestBed.createComponent(DynamicHost);
        fixture.detectChanges();
        const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
        expect(input.required).toBe(true);
        input.value = 'Alice';
        input.dispatchEvent(new Event('input'));
        fixture.detectChanges();
        expect(fixture.componentInstance.name.value).toBe('');
        input.dispatchEvent(new Event('blur'));
        await fixture.whenStable();
        expect(fixture.componentInstance.name.value).toBe('Alice');
        expect(fixture.componentInstance.form.valid).toBe(true);
    });

    it('input -> model, model -> view, touched on blur, disabled, number input', async () => {
        TestBed.configureTestingModule({});
        const reactive = await drive(TestBed.createComponent(ReactiveHostComponent));
        TestBed.resetTestingModule();
        const signal = await drive(TestBed.createComponent(SignalHostComponent));

        recordParity({
            id: 'template-binding',
            title: 'template binding: host input -> model, model -> view, touched on blur, disabled, number input',
            reactive: reactive.steps,
            signal: signal.steps,
            parity: 'yes',
        });
        expect(signal.steps).toEqual(reactive.steps);

        recordParity({
            id: 'disabled-dirty-touched',
            title: 'dirty/touched flags of a control that was dirty and touched, then disabled',
            reactive: reactive.disabledFlags,
            signal: signal.disabledFlags,
            parity: 'differs-intentionally',
            note: 'A disabled field of a signal form does not contribute to touched/dirty (and validity); Reactive Forms keeps the flags of disabled controls.',
        });
        expect(reactive.disabledFlags).toEqual({ dirty: true, touched: true });
        expect(signal.disabledFlags).toEqual({ dirty: false, touched: false });
    });
});

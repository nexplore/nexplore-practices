import {
    ChangeDetectionStrategy,
    Component,
    Directive,
    ElementRef,
    inject,
    input,
    OnInit,
    signal,
    Type,
} from '@angular/core';
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { AsyncValidatorFn, FormControl, FormGroup, NgControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { Observable, of, Subscription } from 'rxjs';
import { PuiFormFieldDirective } from './form-field.directive';
import { FORM_FIELD_CONFIG_DEFAULTS } from './form-field.provider';
import { FormFieldStatus, PuiFormFieldService } from './form-field.service';
import { PUI_FORM_FIELD_CONFIG } from './pui-form-field.config';
import { PuiReadonlyDirective } from './readonly.directive';
import { removeValidatorsOnReadonlyFieldsBehavior } from './remove-validators-on-readonly-fields.behavior';

/** Registers its NgControl with the form field, like the inputs of the UI libraries do. */
@Directive({
    selector: '[puiTestInput]',
    standalone: true,
})
class TestInputDirective implements OnInit {
    private readonly _ngControl = inject(NgControl, { self: true });
    private readonly _formFieldService = inject(PuiFormFieldService);
    private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

    public ngOnInit() {
        this._formFieldService.registerNgControl(this._ngControl, this._elementRef.nativeElement);
    }
}

@Component({
    standalone: true,
    imports: [ReactiveFormsModule, PuiFormFieldDirective, TestInputDirective],
    template: `
        <form [formGroup]="form()">
            <div puiFormField>
                <input puiTestInput formControlName="name" />
            </div>
        </form>
    `,
})
class TestHostComponent {
    public readonly form = signal(createForm('first'));
}

function createForm(name: string, required = false) {
    return new FormGroup({ name: new FormControl(name, required ? [Validators.required] : []) });
}

let subscription: Subscription;

beforeEach(() => (subscription = new Subscription()));
afterEach(() => subscription.unsubscribe());

/** Creates the host and gets the form field service of its input. */
function setup<T>(host: Type<T>) {
    const fixture = TestBed.createComponent(host);
    fixture.detectChanges();
    const service = fixture.debugElement.query(By.directive(TestInputDirective)).injector.get(PuiFormFieldService);
    return { fixture, service };
}

/** Collects the values the stream emits until the end of the test. */
function collect<T>(stream: Observable<T>): T[] {
    const values: T[] = [];
    subscription.add(stream.subscribe((v) => values.push(v)));
    return values;
}

/** Changes the host, then runs change detection and the timers, like a change in the application. */
function update<T>(fixture: ComponentFixture<T>, change: (host: T) => void) {
    change(fixture.componentInstance);
    fixture.detectChanges();
    tick();
}

describe('PuiFormFieldDirective', () => {
    it('should emit the readonly value of the new control after the FormGroup was replaced', fakeAsync(() => {
        const { fixture, service } = setup(TestHostComponent);
        const readonlyValues = collect(service.readonlyValue$);
        tick();
        expect(readonlyValues.at(-1)).toBe('first');

        const secondForm = createForm('second');
        update(fixture, (host) => host.form.set(secondForm));
        expect(readonlyValues.at(-1)).toBe('second');

        secondForm.controls.name.setValue('changed');
        expect(readonlyValues.at(-1)).toBe('changed');
    }));

    it('should ignore value changes of the replaced control', fakeAsync(() => {
        const { fixture, service } = setup(TestHostComponent);
        const firstForm = fixture.componentInstance.form();
        const values = collect(service.value$);
        tick();

        update(fixture, (host) => host.form.set(createForm('second')));
        const count = values.length;

        firstForm.controls.name.setValue('stale');
        expect(values.length).toBe(count);
        expect(values.at(-1)).toBe('second');
    }));

    it('should follow the status and validators of the new control', fakeAsync(() => {
        const { fixture, service } = setup(TestHostComponent);
        const statuses = collect<FormFieldStatus>(service.status$);
        const isRequired = collect(service.isRequired$);
        tick();
        expect(isRequired.at(-1)).toBe(false);

        const requiredForm = createForm('', true);
        update(fixture, (host) => host.form.set(requiredForm));
        expect(statuses.at(-1)).toBe('INVALID');
        expect(isRequired.at(-1)).toBe(true);

        requiredForm.controls.name.setValue('filled');
        expect(statuses.at(-1)).toBe('VALID');
    }));

    it('should not re-emit if change detection runs without a new control', fakeAsync(() => {
        const { fixture, service } = setup(TestHostComponent);
        const readonlyValues = collect(service.readonlyValue$);
        const values = collect(service.value$);
        const statuses = collect(service.status$);
        tick();
        const counts = [readonlyValues.length, values.length, statuses.length];

        fixture.detectChanges();
        fixture.detectChanges();
        tick();

        expect([readonlyValues.length, values.length, statuses.length]).toEqual(counts);
    }));

    // Documented limitation: the form field checks for a new control after a render of the application.
    it('should pick up a control set with FormGroup.setControl() outside of change detection with the next change detection run', fakeAsync(() => {
        const { fixture, service } = setup(TestHostComponent);
        const values = collect(service.value$);
        tick();

        fixture.componentInstance.form().setControl('name', new FormControl('second'));
        tick();
        expect(values.at(-1)).toBe('first');

        fixture.detectChanges();
        tick();
        expect(values.at(-1)).toBe('second');
    }));
});

/** A form field component like the ones of the UI libraries, which use the directive as host directive. */
@Component({
    selector: 'pui-test-field',
    standalone: true,
    hostDirectives: [PuiFormFieldDirective],
    template: '<ng-content />',
})
class TestFieldComponent {}

@Component({
    standalone: true,
    imports: [ReactiveFormsModule, TestFieldComponent, TestInputDirective],
    template: `
        <pui-test-field [formGroup]="form()">
            <input puiTestInput formControlName="name" />
        </pui-test-field>
    `,
})
class FormGroupOnFieldHostComponent {
    public readonly form = signal(createForm('first'));
}

@Component({
    standalone: true,
    imports: [ReactiveFormsModule, TestFieldComponent, TestInputDirective],
    template: `
        <pui-test-field>
            <input puiTestInput [formControl]="control()" />
        </pui-test-field>
    `,
})
class FormControlHostComponent {
    public readonly control = signal(new FormControl('first'));
}

/** An input with its own [formControl] binding inside the template of a child component of the form field. */
@Component({
    selector: 'pui-test-child-input',
    standalone: true,
    imports: [ReactiveFormsModule, TestInputDirective],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<input puiTestInput [formControl]="control()" />`,
})
class TestChildInputComponent {
    public readonly control = input.required<FormControl<string | null>>();
}

@Component({
    standalone: true,
    imports: [TestFieldComponent, TestChildInputComponent],
    template: `
        <pui-test-field>
            <pui-test-child-input [control]="control()" />
        </pui-test-field>
    `,
})
class ChildComponentHostComponent {
    public readonly control = signal(new FormControl<string | null>('first'));
}

@Component({
    standalone: true,
    imports: [ReactiveFormsModule, PuiFormFieldDirective, PuiReadonlyDirective, TestInputDirective],
    // The button is checked before the readonly input and the form field, like a save button in a header.
    template: `
        <button [disabled]="form().invalid">Save</button>
        <form [formGroup]="form()" [puiReadonly]="readonly()">
            <div puiFormField>
                <input puiTestInput formControlName="name" />
            </div>
        </form>
    `,
})
class ReadonlyHostComponent {
    public readonly form = signal(createForm('first', true));
    public readonly readonly = signal(true);
}

describe('PuiFormFieldDirective bound control', () => {
    it('should follow a new FormGroup bound to the form field element itself', fakeAsync(() => {
        const { fixture, service } = setup(FormGroupOnFieldHostComponent);
        const values = collect(service.value$);
        tick();
        expect(values.at(-1)).toBe('first');

        fixture.componentInstance.form.set(createForm('second'));
        fixture.detectChanges();
        tick();

        expect(values.at(-1)).toBe('second');
    }));

    it('should follow a new FormControl bound to a projected input', fakeAsync(() => {
        const { fixture, service } = setup(FormControlHostComponent);
        const values = collect(service.value$);
        tick();
        expect(values.at(-1)).toBe('first');

        fixture.componentInstance.control.set(new FormControl('second'));
        fixture.detectChanges();
        tick();

        expect(values.at(-1)).toBe('second');
    }));

    it('should follow a new FormControl bound inside the template of a child component', fakeAsync(() => {
        const { fixture, service } = setup(ChildComponentHostComponent);
        const values = collect(service.value$);
        tick();
        expect(values.at(-1)).toBe('first');

        const second = new FormControl<string | null>('second');
        fixture.componentInstance.control.set(second);
        fixture.detectChanges();
        tick();
        expect(values.at(-1)).toBe('second');

        second.setValue('changed');
        expect(values.at(-1)).toBe('changed');
    }));

    it('should emit the current dirty and touched state and follow their changes', fakeAsync(() => {
        const { fixture, service } = setup(FormControlHostComponent);
        const dirty = collect(service.dirty$);
        const touched = collect(service.touched$);
        tick();
        expect(dirty).toEqual([false]);
        expect(touched).toEqual([false]);

        const control = fixture.componentInstance.control();
        control.markAsDirty();
        control.markAsTouched();
        expect(dirty.at(-1)).toBe(true);
        expect(touched.at(-1)).toBe(true);

        const touchedControl = new FormControl('second');
        touchedControl.markAsTouched();
        fixture.componentInstance.control.set(touchedControl);
        fixture.detectChanges();
        tick();
        expect(dirty.at(-1)).toBe(false);
        expect(touched.at(-1)).toBe(true);
    }));

    describe('with removeValidatorsOnReadonlyFieldsBehavior', () => {
        beforeEach(() => {
            TestBed.configureTestingModule({
                providers: [
                    {
                        provide: PUI_FORM_FIELD_CONFIG,
                        useValue: {
                            ...FORM_FIELD_CONFIG_DEFAULTS,
                            behaviors: [removeValidatorsOnReadonlyFieldsBehavior()],
                        },
                    },
                ],
            });
        });

        it('should give each control its own validators back after the FormGroup was replaced', fakeAsync(() => {
            const { fixture } = setup(ReadonlyHostComponent);
            tick();
            const firstForm = fixture.componentInstance.form();
            expect(firstForm.controls.name.hasValidator(Validators.required)).toBe(false);

            // The new control is invalid on its own, but its validators are removed while readonly, so its status
            // changes with the swap. That status change is what makes the form field emit.
            const maxLength = Validators.maxLength(3);
            const secondForm = new FormGroup({ name: new FormControl('too long', [maxLength]) });
            update(fixture, (host) => host.form.set(secondForm));
            expect(secondForm.controls.name.errors).toBeNull();
            // The previous control gets its validators back with the swap, not only when readonly is turned off.
            expect(firstForm.controls.name.hasValidator(Validators.required)).toBe(true);

            update(fixture, (host) => host.readonly.set(false));
            expect(firstForm.controls.name.hasValidator(Validators.required)).toBe(true);
            // The cached validators of the first control don't end up on the second one.
            expect(secondForm.controls.name.hasValidator(Validators.required)).toBe(false);
            expect(secondForm.controls.name.errors).toEqual({ maxlength: { requiredLength: 3, actualLength: 8 } });
        }));

        it('should remove the validators of the new control, even if the status stays the same', fakeAsync(() => {
            const { fixture } = setup(ReadonlyHostComponent);
            tick();

            const secondForm = createForm('second', true);
            update(fixture, (host) => host.form.set(secondForm));
            expect(secondForm.controls.name.hasValidator(Validators.required)).toBe(false);

            update(fixture, (host) => host.readonly.set(false));
            expect(secondForm.controls.name.hasValidator(Validators.required)).toBe(true);
        }));

        it('should not change checked bindings during change detection when it removes the validators of the new control', fakeAsync(() => {
            const { fixture } = setup(ReadonlyHostComponent);
            tick();
            fixture.detectChanges();
            const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;

            // Invalid until the behavior removes the required validator of the new control.
            const secondForm = createForm('', true);
            expect(() => update(fixture, (host) => host.form.set(secondForm))).not.toThrow();
            expect(secondForm.valid).toBe(true);

            fixture.detectChanges();
            expect(button.disabled).toBe(false);
        }));

        it('should not change checked bindings during change detection when readonly is turned off', fakeAsync(() => {
            const { fixture } = setup(ReadonlyHostComponent);
            tick();
            const form = fixture.componentInstance.form();
            form.controls.name.setValue('');
            fixture.detectChanges();
            const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
            expect(button.disabled).toBe(false);

            // Restoring the required validator makes the empty field invalid.
            expect(() => update(fixture, (host) => host.readonly.set(false))).not.toThrow();
            expect(form.invalid).toBe(true);

            fixture.detectChanges();
            expect(button.disabled).toBe(true);
        }));

        it('should give an async validator back as async validator', fakeAsync(() => {
            const { fixture } = setup(ReadonlyHostComponent);
            tick();

            const asyncValidator: AsyncValidatorFn = () => of({ checked: true });
            const form = new FormGroup({ name: new FormControl('value', { asyncValidators: [asyncValidator] }) });
            update(fixture, (host) => host.form.set(form));
            expect(form.controls.name.asyncValidator).toBeNull();
            expect(form.controls.name.errors).toBeNull();

            update(fixture, (host) => host.readonly.set(false));
            expect(form.controls.name.asyncValidator).not.toBeNull();
            expect(form.controls.name.validator).toBeNull();
            expect(form.controls.name.errors).toEqual({ checked: true });
        }));

        it('should keep the validators intact when readonly is toggled several times', fakeAsync(() => {
            const { fixture } = setup(ReadonlyHostComponent);
            tick();
            const control = fixture.componentInstance.form().controls.name;

            update(fixture, (host) => host.readonly.set(false));
            update(fixture, (host) => host.readonly.set(true));
            expect(control.hasValidator(Validators.required)).toBe(false);
            update(fixture, (host) => host.readonly.set(false));

            expect(control.hasValidator(Validators.required)).toBe(true);
            control.setValue('');
            expect(control.errors).toEqual({ required: true });
        }));
    });

    describe('with removeValidatorsOnReadonlyFieldsBehavior and an async validator to preserve', () => {
        const asyncValidatorToPreserve: AsyncValidatorFn = () => of({ preserved: true });

        beforeEach(() => {
            TestBed.configureTestingModule({
                providers: [
                    {
                        provide: PUI_FORM_FIELD_CONFIG,
                        useValue: {
                            ...FORM_FIELD_CONFIG_DEFAULTS,
                            behaviors: [removeValidatorsOnReadonlyFieldsBehavior([asyncValidatorToPreserve])],
                        },
                    },
                ],
            });
        });

        it('should give a preserved async validator back as async validator', fakeAsync(() => {
            const { fixture } = setup(ReadonlyHostComponent);
            tick();

            const form = new FormGroup({
                name: new FormControl('value', { asyncValidators: [asyncValidatorToPreserve] }),
            });
            update(fixture, (host) => host.form.set(form));
            expect(form.controls.name.hasAsyncValidator(asyncValidatorToPreserve)).toBe(false);

            update(fixture, (host) => host.readonly.set(false));
            expect(form.controls.name.hasAsyncValidator(asyncValidatorToPreserve)).toBe(true);
            expect(form.controls.name.validator).toBeNull();
            expect(form.controls.name.errors).toEqual({ preserved: true });
        }));
    });
});

describe('PuiFormFieldService displayAsInvalid$', () => {
    @Component({
        standalone: true,
        imports: [ReactiveFormsModule, PuiFormFieldDirective, TestInputDirective],
        template: `
            <form [formGroup]="form()">
                <div puiFormField>
                    <input puiTestInput formControlName="name" />
                </div>
            </form>
        `,
    })
    class InvalidHostComponent {
        public readonly form = signal(createForm('', true));
    }

    describe('with hideInvalidIfUntouched', () => {
        beforeEach(() => {
            TestBed.configureTestingModule({
                providers: [
                    {
                        provide: PUI_FORM_FIELD_CONFIG,
                        useValue: { ...FORM_FIELD_CONFIG_DEFAULTS, hideInvalidIfUntouched: true },
                    },
                ],
            });
        });

        it('should show an invalid control as invalid as soon as it is touched', fakeAsync(() => {
            const { fixture, service } = setup(InvalidHostComponent);
            const displayAsInvalid = collect(service.displayAsInvalid$);
            const errors = collect(service.errors$);
            tick();
            expect(displayAsInvalid.at(-1)).toBe(false);
            expect(errors.at(-1)).toBeNull();

            // E.g. a blur without typing, the status doesn't change.
            fixture.componentInstance.form().controls.name.markAsTouched();
            expect(displayAsInvalid.at(-1)).toBe(true);
            expect(errors.at(-1)).toEqual({ required: true });

            fixture.componentInstance.form().controls.name.markAsUntouched();
            expect(displayAsInvalid.at(-1)).toBe(false);
            expect(errors.at(-1)).toBeNull();
        }));

        it('should show a control as invalid that was marked as touched without an event, with the next status change', fakeAsync(() => {
            const { fixture, service } = setup(InvalidHostComponent);
            const displayAsInvalid = collect(service.displayAsInvalid$);
            tick();

            const control = fixture.componentInstance.form().controls.name;
            control.markAsTouched({ emitEvent: false });
            control.updateValueAndValidity();

            expect(displayAsInvalid.at(-1)).toBe(true);
        }));

        it('should follow the touched state of the new control after the FormGroup was replaced', fakeAsync(() => {
            const { fixture, service } = setup(InvalidHostComponent);
            const displayAsInvalid = collect(service.displayAsInvalid$);
            const errors = collect(service.errors$);
            const firstForm = fixture.componentInstance.form();
            firstForm.controls.name.markAsTouched();
            tick();
            expect(displayAsInvalid.at(-1)).toBe(true);

            const secondForm = createForm('', true);
            update(fixture, (host) => host.form.set(secondForm));
            expect(displayAsInvalid.at(-1)).toBe(false);
            expect(errors.at(-1)).toBeNull();

            firstForm.controls.name.markAsUntouched();
            firstForm.controls.name.markAsTouched();
            expect(displayAsInvalid.at(-1)).toBe(false);

            secondForm.controls.name.markAsTouched();
            expect(displayAsInvalid.at(-1)).toBe(true);
            expect(errors.at(-1)).toEqual({ required: true });
        }));
    });

    it('should show an untouched invalid control as invalid without hideInvalidIfUntouched', fakeAsync(() => {
        const { fixture, service } = setup(InvalidHostComponent);
        const displayAsInvalid = collect(service.displayAsInvalid$);
        const errors = collect(service.errors$);
        tick();
        expect(displayAsInvalid.at(-1)).toBe(true);
        expect(errors.at(-1)).toEqual({ required: true });

        fixture.componentInstance.form().controls.name.setValue('filled');
        expect(displayAsInvalid.at(-1)).toBe(false);
        expect(errors.at(-1)).toBeNull();
    }));

    it('should follow changed errors while the control stays invalid', fakeAsync(() => {
        const { fixture, service } = setup(InvalidHostComponent);
        const errors = collect(service.errors$);
        const control = fixture.componentInstance.form().controls.name;
        control.addValidators(Validators.minLength(3));
        tick();

        control.setValue('ab');
        expect(errors.at(-1)).toEqual({ minlength: { requiredLength: 3, actualLength: 2 } });
    }));
});

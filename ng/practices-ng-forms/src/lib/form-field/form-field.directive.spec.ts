import { Component, Directive, ElementRef, inject, OnInit, signal } from '@angular/core';
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { FormControl, FormGroup, NgControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { PuiFormFieldDirective } from './form-field.directive';
import { FormFieldStatus, PuiFormFieldService } from './form-field.service';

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

describe('PuiFormFieldDirective', () => {
    let fixture: ComponentFixture<TestHostComponent>;
    let service: PuiFormFieldService;
    let subscription: Subscription;

    beforeEach(() => {
        fixture = TestBed.createComponent(TestHostComponent);
        service = fixture.debugElement.children[0].children[0].injector.get(PuiFormFieldService);
        subscription = new Subscription();
    });

    afterEach(() => subscription.unsubscribe());

    function collect<T>(name: 'readonlyValue$' | 'value$' | 'status$' | 'isRequired$') {
        const values: T[] = [];
        subscription.add(service[name].subscribe((v) => values.push(v as T)));
        return values;
    }

    function swapForm(form: FormGroup) {
        fixture.componentInstance.form.set(form);
        fixture.detectChanges();
        tick();
    }

    it('should show the value of the new control in readonly mode after the FormGroup was replaced', fakeAsync(() => {
        fixture.detectChanges();
        const readonlyValues = collect<string>('readonlyValue$');
        tick();
        expect(readonlyValues.at(-1)).toBe('first');

        const secondForm = createForm('second');
        swapForm(secondForm);
        expect(readonlyValues.at(-1)).toBe('second');

        secondForm.controls.name.setValue('changed');
        expect(readonlyValues.at(-1)).toBe('changed');
    }));

    it('should ignore value changes of the replaced control', fakeAsync(() => {
        const firstForm = fixture.componentInstance.form();
        fixture.detectChanges();
        const values = collect<string>('value$');
        tick();

        swapForm(createForm('second'));
        const count = values.length;

        firstForm.controls.name.setValue('stale');
        expect(values.length).toBe(count);
        expect(values.at(-1)).toBe('second');
    }));

    it('should follow the status and validators of the new control', fakeAsync(() => {
        fixture.detectChanges();
        const statuses = collect<FormFieldStatus>('status$');
        const isRequired = collect<boolean>('isRequired$');
        tick();
        expect(isRequired.at(-1)).toBe(false);

        const requiredForm = createForm('', true);
        swapForm(requiredForm);
        expect(statuses.at(-1)).toBe('INVALID');
        expect(isRequired.at(-1)).toBe(true);

        requiredForm.controls.name.setValue('filled');
        expect(statuses.at(-1)).toBe('VALID');
    }));

    it('should not re-emit if change detection runs without a new control', fakeAsync(() => {
        fixture.detectChanges();
        const readonlyValues = collect<string>('readonlyValue$');
        tick();
        const count = readonlyValues.length;

        fixture.detectChanges();
        fixture.detectChanges();
        tick();

        expect(readonlyValues.length).toBe(count);
    }));
});

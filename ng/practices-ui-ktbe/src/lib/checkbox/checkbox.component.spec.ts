import { Component, signal } from '@angular/core';
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { FORM_CONFIG, FormConfig } from '../form/form.config';
import { PuibeCheckboxComponent } from './checkbox.component';

@Component({
    standalone: true,
    imports: [ReactiveFormsModule, PuibeCheckboxComponent],
    template: `
        <form [formGroup]="form()">
            <puibe-checkbox formControlName="accepted" label="Accept"></puibe-checkbox>
        </form>
    `,
})
class TestHostComponent {
    public readonly form = signal(createForm(false));
}

function createForm(accepted: boolean, required = false) {
    return new FormGroup({
        accepted: new FormControl(accepted, required ? [Validators.requiredTrue] : []),
    });
}

describe('PuibeCheckboxComponent', () => {
    let fixture: ComponentFixture<TestHostComponent>;

    function setup(config?: Partial<FormConfig>) {
        TestBed.configureTestingModule({
            imports: [TranslateModule.forRoot()],
            providers: config ? [{ provide: FORM_CONFIG, useValue: config }] : [],
        });
        fixture = TestBed.createComponent(TestHostComponent);
        render();
    }

    function render() {
        fixture.detectChanges();
        tick();
        fixture.detectChanges();
    }

    function input() {
        return fixture.nativeElement.querySelector('input[type="checkbox"]') as HTMLInputElement;
    }

    function errorTexts() {
        const errors = fixture.nativeElement.querySelector('[id$="-error"]') as HTMLElement;
        return Array.from(errors.querySelectorAll('div')).map((el) => (el as HTMLElement).textContent?.trim());
    }

    function swapForm(form: FormGroup) {
        fixture.componentInstance.form.set(form);
        render();
    }

    it('should show the value of the bound control', fakeAsync(() => {
        setup();

        expect(input().checked).toBe(false);

        fixture.componentInstance.form().controls.accepted.setValue(true);
        render();

        expect(input().checked).toBe(true);
    }));

    it('should follow the value of a new control after the FormGroup was replaced', fakeAsync(() => {
        setup();
        const firstForm = fixture.componentInstance.form();

        const secondForm = createForm(true);
        swapForm(secondForm);
        expect(input().checked).toBe(true);

        firstForm.controls.accepted.setValue(false);
        render();
        expect(input().checked).toBe(true);

        secondForm.controls.accepted.setValue(false);
        render();
        expect(input().checked).toBe(false);
    }));

    it('should write a click to the new control after the FormGroup was replaced', fakeAsync(() => {
        setup();
        const firstForm = fixture.componentInstance.form();
        const secondForm = createForm(false);
        swapForm(secondForm);

        input().click();
        render();

        expect(secondForm.controls.accepted.value).toBe(true);
        expect(secondForm.controls.accepted.touched).toBe(true);
        expect(firstForm.controls.accepted.value).toBe(false);
    }));

    it('should show the errors of a new control after the FormGroup was replaced', fakeAsync(() => {
        setup();
        expect(errorTexts()).toEqual([]);

        const requiredForm = createForm(false, true);
        swapForm(requiredForm);
        expect(errorTexts()).toEqual(['Messages.Validation_Required']);

        requiredForm.controls.accepted.setValue(true);
        render();
        expect(errorTexts()).toEqual([]);
    }));

    it('should no longer show the errors of the replaced control', fakeAsync(() => {
        setup();
        swapForm(createForm(false, true));
        expect(errorTexts()).toEqual(['Messages.Validation_Required']);

        swapForm(createForm(false));

        expect(errorTexts()).toEqual([]);
    }));

    describe('with hideInvalidIfUntouched', () => {
        it('should show the errors only after the control was touched', fakeAsync(() => {
            setup({ hideInvalidIfUntouched: true });
            swapForm(createForm(false, true));
            expect(errorTexts()).toEqual([]);

            fixture.componentInstance.form().controls.accepted.markAsTouched();
            render();

            expect(errorTexts()).toEqual(['Messages.Validation_Required']);
        }));

        it('should hide the errors again for an untouched new control', fakeAsync(() => {
            setup({ hideInvalidIfUntouched: true });
            const touchedForm = createForm(false, true);
            touchedForm.controls.accepted.markAsTouched();
            swapForm(touchedForm);
            expect(errorTexts()).toEqual(['Messages.Validation_Required']);

            swapForm(createForm(false, true));

            expect(errorTexts()).toEqual([]);
        }));

        it('should show the errors when the checkbox loses the focus without a change', fakeAsync(() => {
            setup({ hideInvalidIfUntouched: true });
            swapForm(createForm(false, true));
            expect(errorTexts()).toEqual([]);

            input().dispatchEvent(new FocusEvent('blur'));
            render();

            expect(fixture.componentInstance.form().controls.accepted.touched).toBe(true);
            expect(errorTexts()).toEqual(['Messages.Validation_Required']);
        }));
    });
});

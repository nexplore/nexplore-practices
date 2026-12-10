import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { describe, expect, it } from '@jest/globals';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form, FormField } from '@angular/forms/signals';
import { PuiReadonlyDirective } from '@nexplore/practices-ng-forms';
import { provideTranslateService } from '@ngx-translate/core';
import { PuiInputDirective } from '../input/input.directive';
import { PuiFormFieldComponent } from './form-field.component';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

@Component({
    imports: [PuiFormFieldComponent, PuiInputDirective, FormField, PuiReadonlyDirective],
    template: `<div [puiReadonly]="true">
        <pui-form-field readonlyEmptyValuePlaceholder="none">
            <input puiInput [formField]="valueForm.value" />
        </pui-form-field>
    </div>`,
})
class HostComponent {
    readonly model = signal<{ value: unknown }>({ value: null });
    readonly valueForm = form(this.model);
}

describe('pui-form-field in readonly mode', () => {
    /** Renders the field readonly with a field holding `value`, returns what the field displays. */
    async function displayedFor(value: unknown): Promise<string> {
        TestBed.configureTestingModule({ providers: [provideTranslateService()] });
        const fixture = TestBed.createComponent(HostComponent);
        fixture.componentInstance.model.set({ value });
        await fixture.whenStable();
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
        return (fixture.nativeElement as HTMLElement).textContent?.replace(/\s+/g, ' ').trim() ?? '';
    }

    it('shows text', async () => {
        expect(await displayedFor('hello')).toContain('hello');
    });

    it('shows the number 0 instead of the placeholder', async () => {
        const text = await displayedFor(0);

        expect(text).toContain('0');
        expect(text).not.toContain('none');
    });

    it.each([
        ['null', null],
        ['an empty string', ''],
    ])('shows the placeholder for %s', async (_label, value) => {
        expect(await displayedFor(value)).toContain('none');
    });
});

import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { describe, expect, it } from '@jest/globals';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { disabled, form, FormField, required } from '@angular/forms/signals';
import { PuiFormFieldComponent } from '../form-field/form-field.component';
import { PuiLabelDirective } from '../form-field/label.directive';
import { PuiInputDirective } from '../input/input.directive';
import { PuiFileInputDirective } from './file-input.directive';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

const defaultPlaceholder = 'No file selected';

@Component({
    imports: [PuiFormFieldComponent, PuiLabelDirective, PuiInputDirective, PuiFileInputDirective, FormField],
    template: `<pui-form-field id="default">
            <label puiLabel>File</label>
            <input puiInput type="file" [formField]="fileForm.file" />
        </pui-form-field>
        <pui-form-field id="custom">
            <label puiLabel>CV</label>
            <input puiInput type="file" placeholder="Upload your CV" [formField]="fileForm.cv" />
        </pui-form-field>`,
})
class HostComponent {
    readonly locked = signal(false);
    readonly model = signal<{ file: File | string | null; cv: File | string | null }>({
        file: 'existing.pdf',
        cv: null,
    });
    readonly fileForm = form(this.model, (path) => {
        required(path.file);
        disabled(path.file, () => this.locked());
    });
}

async function settle(fixture: ComponentFixture<unknown>) {
    for (let i = 0; i < 3; i++) {
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
    }
}

async function render() {
    TestBed.configureTestingModule({});
    const fixture = TestBed.createComponent(HostComponent);
    await settle(fixture);
    const element = fixture.nativeElement as HTMLElement;
    return {
        fixture,
        host: fixture.componentInstance,
        input: (id = 'default') => element.querySelector(`#${id} input`) as HTMLInputElement,
        overlayText: (id = 'default') =>
            element.querySelector(`#${id} [aria-hidden="true"].pointer-events-none`)?.textContent?.trim() ?? '',
        errors: (id = 'default') => element.querySelector(`#${id} [id$="-error"]`)?.textContent?.trim() ?? '',
    };
}

describe('PuiFileInputDirective', () => {
    it('names the button that opens the file picker', async () => {
        const { fixture } = await render();
        const button = fixture.nativeElement.querySelector('#default [data-form-field-icon-btn]');
        expect(button.getAttribute('aria-label')).toBe('Choose file');
    });

    it('shows a string value as is and the placeholder without a value', async () => {
        const { overlayText } = await render();

        expect(overlayText()).toBe('existing.pdf');
        expect(overlayText('custom')).toBe('Upload your CV');
    });

    it('writes the chosen file to the field and shows its name', async () => {
        const { fixture, host, input, overlayText } = await render();
        const file = new File([], 'document.pdf');

        Object.defineProperty(input(), 'files', { value: [file] });
        input().dispatchEvent(new Event('change'));
        await settle(fixture);

        expect(host.model().file).toBe(file);
        expect(host.fileForm.file().touched()).toBe(true);
        expect(overlayText()).toBe('document.pdf');
    });

    it.each(['cancel', 'blur'])('marks the file touched on %s without losing the value', async (event) => {
        const { host, input } = await render();
        expect(host.fileForm.file().touched()).toBe(false);
        input().dispatchEvent(new Event(event));
        expect(host.fileForm.file().touched()).toBe(true);
        expect(host.model().file).toBe('existing.pdf');
    });

    it('shows the placeholder again and the required error when the value is reset', async () => {
        const { fixture, host, overlayText, errors } = await render();

        host.model.update((value) => ({ ...value, file: null }));
        await settle(fixture);

        expect(overlayText()).toBe(defaultPlaceholder);
        expect(errors()).toContain('Messages.Validation_Required');
    });

    it('shows the placeholder for an empty string', async () => {
        const { fixture, host, overlayText } = await render();

        host.model.update((value) => ({ ...value, file: '' }));
        await settle(fixture);

        expect(overlayText()).toBe(defaultPlaceholder);
    });

    it('follows the disabled state of the field', async () => {
        const { fixture, host, input } = await render();

        host.locked.set(true);
        await settle(fixture);

        expect(input().disabled).toBe(true);
        expect(input('custom').disabled).toBe(false);
    });
});

import { DecimalPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { provideTranslateService } from '@ngx-translate/core';
import { FormFieldService } from '../form-field/form-field.service';
import { PuibeInputDirective } from './input.directive';

// line-height 20px, padding-top/bottom 10px, border-top/bottom 1px: one row adds 20px to 22px of padding and border.
const TEXTAREA_STYLE = 'box-sizing: border-box; line-height: 20px; padding: 10px; border: 1px solid';

@Component({
    standalone: true,
    imports: [PuibeInputDirective, ReactiveFormsModule],
    providers: [FormFieldService, DecimalPipe],
    template: `
        <textarea
            puibeInput
            [autosize]="autosize()"
            [minRows]="minRows()"
            [maxRows]="maxRows()"
            [formControl]="control"
            style="${TEXTAREA_STYLE}"
        ></textarea>
    `,
})
class TestTextareaHostComponent {
    control = new FormControl('');
    autosize = signal(false);
    minRows = signal<number | undefined>(undefined);
    maxRows = signal<number | undefined>(undefined);
}

@Component({
    standalone: true,
    imports: [PuibeInputDirective, ReactiveFormsModule],
    providers: [FormFieldService, DecimalPipe],
    template: `<textarea puibeInput autosize maxRows="3" [formControl]="control" style="${TEXTAREA_STYLE}"></textarea>`,
})
class TestTextareaAttributeHostComponent {
    control = new FormControl('');
}

@Component({
    standalone: true,
    imports: [PuibeInputDirective, ReactiveFormsModule],
    providers: [FormFieldService, DecimalPipe],
    template: `<input puibeInput type="text" autosize maxRows="3" [formControl]="control" />`,
})
class TestInputHostComponent {
    control = new FormControl('');
}

describe('PuibeInputDirective autosize', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideTranslateService()] });
    });

    async function setup(options: { autosize?: boolean; minRows?: number; maxRows?: number } = {}) {
        const fixture = TestBed.createComponent(TestTextareaHostComponent);
        fixture.componentInstance.autosize.set(options.autosize ?? false);
        fixture.componentInstance.minRows.set(options.minRows);
        fixture.componentInstance.maxRows.set(options.maxRows);
        fixture.detectChanges();
        await fixture.whenStable();
        const textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
        return { fixture, textarea, host: fixture.componentInstance };
    }

    it('should not size the textarea to its content by default', async () => {
        const { textarea } = await setup({ minRows: 2, maxRows: 4 });

        expect(textarea.classList).not.toContain('field-sizing-content');
        expect(textarea.style.minHeight).toBe('');
        expect(textarea.style.maxHeight).toBe('');
    });

    it('should size the textarea to its content with autosize', async () => {
        const { textarea } = await setup({ autosize: true });

        expect(textarea.classList).toContain('field-sizing-content');
        expect(textarea.classList).toContain('resize-none');
        expect(textarea.style.minHeight).toBe('');
        expect(textarea.style.maxHeight).toBe('');
    });

    it('should limit the height to minRows and maxRows, including padding and border', async () => {
        const { textarea } = await setup({ autosize: true, minRows: 2, maxRows: 4 });

        expect(textarea.style.minHeight).toBe('62px');
        expect(textarea.style.maxHeight).toBe('102px');
    });

    it('should follow changes of the inputs', async () => {
        const { fixture, textarea, host } = await setup({ autosize: true, maxRows: 3 });

        host.maxRows.set(5);
        fixture.detectChanges();
        await fixture.whenStable();
        expect(textarea.style.maxHeight).toBe('122px');

        host.autosize.set(false);
        fixture.detectChanges();
        await fixture.whenStable();
        expect(textarea.classList).not.toContain('field-sizing-content');
        expect(textarea.classList).not.toContain('resize-none');
        expect(textarea.style.maxHeight).toBe('');
    });

    it('should accept autosize and the row limits as plain attributes', async () => {
        const fixture = TestBed.createComponent(TestTextareaAttributeHostComponent);
        fixture.detectChanges();
        await fixture.whenStable();
        const textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;

        expect(textarea.classList).toContain('field-sizing-content');
        expect(textarea.style.maxHeight).toBe('82px');
    });

    it('should ignore autosize on an input element', async () => {
        const fixture = TestBed.createComponent(TestInputHostComponent);
        fixture.detectChanges();
        await fixture.whenStable();
        const element = fixture.nativeElement.querySelector('input') as HTMLInputElement;

        expect(element.classList).not.toContain('field-sizing-content');
        expect(element.style.maxHeight).toBe('');
    });
});

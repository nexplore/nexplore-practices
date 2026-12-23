import { DecimalPipe } from '@angular/common';
import { Component, ElementRef, input, signal, viewChild } from '@angular/core';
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
    template: `
        <textarea
            puibeInput
            [autosize]="autosize()"
            [maxRows]="maxRows()"
            [formControl]="control"
            style="${TEXTAREA_STYLE}; min-height: 50px; max-height: 300px"
        ></textarea>
    `,
})
class TestTextareaOwnLimitsHostComponent {
    control = new FormControl('');
    autosize = signal(true);
    maxRows = signal<number | undefined>(undefined);
}

/** Projects its content only while shown, like puibe-form-field in readonly mode. */
@Component({
    standalone: true,
    selector: 'puibe-test-toggle',
    template: `
        @if (show()) {
            <ng-content />
        }
    `,
})
class TestToggleComponent {
    show = input(false);
}

@Component({
    standalone: true,
    imports: [PuibeInputDirective, ReactiveFormsModule, TestToggleComponent],
    providers: [FormFieldService, DecimalPipe],
    template: `
        <puibe-test-toggle [show]="show()">
            <textarea
                #textarea
                puibeInput
                autosize
                minRows="2"
                maxRows="4"
                [formControl]="control"
                style="${TEXTAREA_STYLE}"
            ></textarea>
        </puibe-test-toggle>
    `,
})
class TestProjectedTextareaHostComponent {
    control = new FormControl('');
    show = signal(false);
    textarea = viewChild.required<ElementRef<HTMLTextAreaElement>>('textarea');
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

    afterEach(() => {
        jest.restoreAllMocks();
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

    it('should compute the row limits once a textarea that was not in the DOM is inserted', async () => {
        // Browsers return an empty computed style for an element that is not in the DOM, jsdom does not.
        const getComputedStyle = window.getComputedStyle.bind(window);
        jest.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudoElement) =>
            element.isConnected ? getComputedStyle(element, pseudoElement) : document.createElement('div').style
        );
        const fixture = TestBed.createComponent(TestProjectedTextareaHostComponent);
        fixture.detectChanges();
        await fixture.whenStable();
        const textarea = fixture.componentInstance.textarea().nativeElement;
        expect(textarea.isConnected).toBe(false);

        fixture.componentInstance.show.set(true);
        fixture.detectChanges();
        await fixture.whenStable();

        expect(textarea.isConnected).toBe(true);
        expect(textarea.style.minHeight).toBe('62px');
        expect(textarea.style.maxHeight).toBe('102px');
    });

    it('should keep a min-height and max-height set by the consumer', async () => {
        const fixture = TestBed.createComponent(TestTextareaOwnLimitsHostComponent);
        fixture.detectChanges();
        await fixture.whenStable();
        const host = fixture.componentInstance;
        const textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;

        expect(textarea.style.minHeight).toBe('50px');
        expect(textarea.style.maxHeight).toBe('300px');

        host.autosize.set(false);
        fixture.detectChanges();
        await fixture.whenStable();
        expect(textarea.style.minHeight).toBe('50px');
        expect(textarea.style.maxHeight).toBe('300px');
    });

    it('should remove only the max-height it set itself', async () => {
        const fixture = TestBed.createComponent(TestTextareaOwnLimitsHostComponent);
        const host = fixture.componentInstance;
        host.maxRows.set(3);
        fixture.detectChanges();
        await fixture.whenStable();
        const textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
        expect(textarea.style.maxHeight).toBe('82px');

        host.maxRows.set(undefined);
        fixture.detectChanges();
        await fixture.whenStable();
        expect(textarea.style.maxHeight).toBe('');
        expect(textarea.style.minHeight).toBe('50px');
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

import { DecimalPipe } from '@angular/common';
import { Component, ElementRef, input, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { provideTranslateService } from '@ngx-translate/core';
import { FormFieldService } from '../form-field/form-field.service';
import { PuibeInputDirective } from './input.directive';

@Component({
    standalone: true,
    imports: [PuibeInputDirective, ReactiveFormsModule],
    providers: [FormFieldService, DecimalPipe],
    template: `
        <textarea
            puibeInput
            [puibeAutosize]="autosize()"
            [minRows]="minRows()"
            [maxRows]="maxRows()"
            [formControl]="control"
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
    template: `<textarea puibeInput puibeAutosize maxRows="3" [formControl]="control"></textarea>`,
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
            [puibeAutosize]="autosize()"
            [maxRows]="maxRows()"
            [formControl]="control"
            style="min-height: 50px; max-height: 300px"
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
            <textarea #textarea puibeInput puibeAutosize minRows="2" maxRows="4" [formControl]="control"></textarea>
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
    template: `<input puibeInput type="text" puibeAutosize maxRows="3" [formControl]="control" />`,
})
class TestInputHostComponent {
    control = new FormControl('');
}

/** A textarea that sizes itself with the Tailwind class, without puibeAutosize. */
@Component({
    standalone: true,
    imports: [PuibeInputDirective, ReactiveFormsModule],
    providers: [FormFieldService, DecimalPipe],
    template: `<textarea puibeInput class="field-sizing-content resize-none" [formControl]="control"></textarea>`,
})
class TestOwnFieldSizingHostComponent {
    control = new FormControl('');
}

/** A textarea with the attributes of another autosize directive, e.g. ngx-autosize. */
@Component({
    standalone: true,
    imports: [PuibeInputDirective, ReactiveFormsModule],
    providers: [FormFieldService, DecimalPipe],
    template: `<textarea puibeInput autosize maxRows="3" [formControl]="control"></textarea>`,
})
class TestForeignAutosizeHostComponent {
    control = new FormControl('');
}

// The vertical padding (py-ktbe-4.5) and border of the textarea are added to the rows.
const rows = (count: number) => `calc(${count}lh + 2.25rem + 2px)`;
const AUTOSIZE_CLASS = 'field-sizing-content';
const RESIZE_NONE_CLASS = 'supports-[field-sizing:content]:resize-none';

describe('PuibeInputDirective autosize', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideTranslateService()] });
    });

    async function render(fixture: { detectChanges(): void; whenStable(): Promise<unknown> }) {
        fixture.detectChanges();
        await fixture.whenStable();
    }

    async function setup(options: { autosize?: boolean; minRows?: number; maxRows?: number } = {}) {
        const fixture = TestBed.createComponent(TestTextareaHostComponent);
        fixture.componentInstance.autosize.set(options.autosize ?? false);
        fixture.componentInstance.minRows.set(options.minRows);
        fixture.componentInstance.maxRows.set(options.maxRows);
        await render(fixture);
        const textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
        return { fixture, textarea, host: fixture.componentInstance };
    }

    it('should not size the textarea to its content by default', async () => {
        const { textarea } = await setup({ minRows: 2, maxRows: 4 });

        expect(textarea.classList).not.toContain(AUTOSIZE_CLASS);
        expect(textarea.style.minHeight).toBe('');
        expect(textarea.style.maxHeight).toBe('');
    });

    it('should size the textarea to its content with puibeAutosize', async () => {
        const { textarea } = await setup({ autosize: true });

        expect(textarea.classList).toContain(AUTOSIZE_CLASS);
        expect(textarea.classList).toContain(RESIZE_NONE_CLASS);
        expect(textarea.style.minHeight).toBe('');
        expect(textarea.style.maxHeight).toBe('');
    });

    it('should limit the height to minRows and maxRows, including padding and border', async () => {
        const { textarea } = await setup({ autosize: true, minRows: 2, maxRows: 4 });

        expect(textarea.style.minHeight).toBe(rows(2));
        expect(textarea.style.maxHeight).toBe(rows(4));
    });

    it('should not let the default min-height exceed maxRows', async () => {
        const { textarea } = await setup({ autosize: true, maxRows: 1 });

        expect(textarea.style.minHeight).toBe(`min(5rem, ${rows(1)})`);
        expect(textarea.style.maxHeight).toBe(rows(1));
    });

    it('should not let minRows exceed maxRows', async () => {
        const { textarea } = await setup({ autosize: true, minRows: 5, maxRows: 3 });

        expect(textarea.style.minHeight).toBe(rows(3));
        expect(textarea.style.maxHeight).toBe(rows(3));
    });

    it('should follow changes of the inputs', async () => {
        const { fixture, textarea, host } = await setup({ autosize: true, maxRows: 3 });

        host.maxRows.set(5);
        await render(fixture);
        expect(textarea.style.maxHeight).toBe(rows(5));

        host.autosize.set(false);
        await render(fixture);
        expect(textarea.classList).not.toContain(AUTOSIZE_CLASS);
        expect(textarea.classList).not.toContain(RESIZE_NONE_CLASS);
        expect(textarea.style.minHeight).toBe('');
        expect(textarea.style.maxHeight).toBe('');
    });

    it('should accept puibeAutosize and the row limits as plain attributes', async () => {
        const fixture = TestBed.createComponent(TestTextareaAttributeHostComponent);
        await render(fixture);
        const textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;

        expect(textarea.classList).toContain(AUTOSIZE_CLASS);
        expect(textarea.style.maxHeight).toBe(rows(3));
    });

    it('should set the row limits on a textarea that is not in the DOM yet', async () => {
        const fixture = TestBed.createComponent(TestProjectedTextareaHostComponent);
        await render(fixture);
        const textarea = fixture.componentInstance.textarea().nativeElement;
        expect(textarea.isConnected).toBe(false);
        expect(textarea.style.minHeight).toBe(rows(2));

        fixture.componentInstance.show.set(true);
        await render(fixture);

        expect(textarea.isConnected).toBe(true);
        expect(textarea.style.minHeight).toBe(rows(2));
        expect(textarea.style.maxHeight).toBe(rows(4));
    });

    it('should keep a min-height and max-height set by the consumer without row limits', async () => {
        const fixture = TestBed.createComponent(TestTextareaOwnLimitsHostComponent);
        await render(fixture);
        const textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;

        expect(textarea.style.minHeight).toBe('50px');
        expect(textarea.style.maxHeight).toBe('300px');

        fixture.componentInstance.autosize.set(false);
        await render(fixture);
        expect(textarea.style.minHeight).toBe('50px');
        expect(textarea.style.maxHeight).toBe('300px');
    });

    it('should restore the min-height and max-height of the consumer when maxRows is removed', async () => {
        const fixture = TestBed.createComponent(TestTextareaOwnLimitsHostComponent);
        const host = fixture.componentInstance;
        host.maxRows.set(3);
        await render(fixture);
        const textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
        expect(textarea.style.maxHeight).toBe(rows(3));

        host.maxRows.set(undefined);
        await render(fixture);
        expect(textarea.style.minHeight).toBe('50px');
        expect(textarea.style.maxHeight).toBe('300px');
    });

    it('should leave a max-height alone that someone else changed in the meantime', async () => {
        const fixture = TestBed.createComponent(TestTextareaOwnLimitsHostComponent);
        const host = fixture.componentInstance;
        host.maxRows.set(3);
        await render(fixture);
        const textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;

        textarea.style.maxHeight = '200px';
        host.autosize.set(false);
        await render(fixture);

        expect(textarea.style.maxHeight).toBe('200px');
    });

    it('should keep the field-sizing class of a consumer that does not use puibeAutosize', async () => {
        const fixture = TestBed.createComponent(TestOwnFieldSizingHostComponent);
        await render(fixture);
        const textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;

        expect(textarea.classList).toContain(AUTOSIZE_CLASS);
        expect(textarea.classList).toContain('resize-none');
    });

    it('should not react to a plain autosize attribute, e.g. of another autosize directive', async () => {
        const fixture = TestBed.createComponent(TestForeignAutosizeHostComponent);
        await render(fixture);
        const textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;

        expect(textarea.classList).not.toContain(AUTOSIZE_CLASS);
        expect(textarea.style.maxHeight).toBe('');
    });

    it('should ignore puibeAutosize on an input element', async () => {
        const fixture = TestBed.createComponent(TestInputHostComponent);
        await render(fixture);
        const element = fixture.nativeElement.querySelector('input') as HTMLInputElement;

        expect(element.classList).not.toContain(AUTOSIZE_CLASS);
        expect(element.style.maxHeight).toBe('');
    });
});

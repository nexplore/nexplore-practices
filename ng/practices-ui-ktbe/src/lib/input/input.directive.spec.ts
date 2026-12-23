import { DecimalPipe } from '@angular/common';
import { Component, ElementRef, input, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { provideTranslateService } from '@ngx-translate/core';
import { FormFieldService } from '../form-field/form-field.service';
import { PuibeInputDirective } from './input.directive';

// padding-top/bottom 10px and border-top/bottom 1px: a row limit is calc(<rows>lh + 22px).
const TEXTAREA_STYLE = 'box-sizing: border-box; line-height: 20px; padding: 10px; border: 1px solid';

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
    template: `<textarea
        puibeInput
        puibeAutosize
        maxRows="3"
        [formControl]="control"
        style="${TEXTAREA_STYLE}"
    ></textarea>`,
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
                puibeAutosize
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
    template: `<input puibeInput type="text" puibeAutosize maxRows="3" [formControl]="control" />`,
})
class TestInputHostComponent {
    control = new FormControl('');
}

/** A textarea with the attributes of another autosize directive, e.g. ngx-autosize. */
@Component({
    standalone: true,
    imports: [PuibeInputDirective, ReactiveFormsModule],
    providers: [FormFieldService, DecimalPipe],
    template: `<textarea puibeInput autosize maxRows="3" [formControl]="control" style="${TEXTAREA_STYLE}"></textarea>`,
})
class TestForeignAutosizeHostComponent {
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

    it('should size the textarea to its content with puibeAutosize', async () => {
        const { textarea } = await setup({ autosize: true });

        expect(textarea.classList).toContain('field-sizing-content');
        expect(textarea.classList).toContain('supports-[field-sizing:content]:resize-none');
        expect(textarea.style.minHeight).toBe('');
        expect(textarea.style.maxHeight).toBe('');
    });

    it('should limit the height to minRows and maxRows, including padding and border', async () => {
        const { textarea } = await setup({ autosize: true, minRows: 2, maxRows: 4 });

        expect(textarea.style.minHeight).toBe('calc(2lh + 22px)');
        expect(textarea.style.maxHeight).toBe('calc(4lh + 22px)');
    });

    it('should follow changes of the inputs', async () => {
        const { fixture, textarea, host } = await setup({ autosize: true, maxRows: 3 });

        host.maxRows.set(5);
        fixture.detectChanges();
        await fixture.whenStable();
        expect(textarea.style.maxHeight).toBe('calc(5lh + 22px)');

        host.autosize.set(false);
        fixture.detectChanges();
        await fixture.whenStable();
        expect(textarea.classList).not.toContain('field-sizing-content');
        expect(textarea.classList).not.toContain('supports-[field-sizing:content]:resize-none');
        expect(textarea.style.maxHeight).toBe('');
    });

    it('should accept puibeAutosize and the row limits as plain attributes', async () => {
        const fixture = TestBed.createComponent(TestTextareaAttributeHostComponent);
        fixture.detectChanges();
        await fixture.whenStable();
        const textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;

        expect(textarea.classList).toContain('field-sizing-content');
        expect(textarea.style.maxHeight).toBe('calc(3lh + 22px)');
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
        expect(textarea.style.minHeight).toBe('calc(2lh + 22px)');
        expect(textarea.style.maxHeight).toBe('calc(4lh + 22px)');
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

    it('should restore the max-height of the consumer when maxRows is removed', async () => {
        const fixture = TestBed.createComponent(TestTextareaOwnLimitsHostComponent);
        const host = fixture.componentInstance;
        host.maxRows.set(3);
        fixture.detectChanges();
        await fixture.whenStable();
        const textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
        expect(textarea.style.maxHeight).toBe('calc(3lh + 22px)');

        host.maxRows.set(4);
        fixture.detectChanges();
        await fixture.whenStable();
        expect(textarea.style.maxHeight).toBe('calc(4lh + 22px)');

        host.maxRows.set(undefined);
        fixture.detectChanges();
        await fixture.whenStable();
        expect(textarea.style.maxHeight).toBe('300px');
        expect(textarea.style.minHeight).toBe('50px');
    });

    it('should lower a larger default min-height to maxRows and restore it afterwards', async () => {
        const fixture = TestBed.createComponent(TestTextareaOwnLimitsHostComponent);
        const host = fixture.componentInstance;
        // One row is 20px + 22px = 42px, below the min-height of 50px.
        host.maxRows.set(1);
        fixture.detectChanges();
        await fixture.whenStable();
        const textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
        expect(textarea.style.minHeight).toBe('min(50px, calc(1lh + 22px))');
        expect(textarea.style.maxHeight).toBe('calc(1lh + 22px)');

        // Three rows are 82px: the min-height of 50px does not get in the way.
        host.maxRows.set(3);
        fixture.detectChanges();
        await fixture.whenStable();
        expect(textarea.style.minHeight).toBe('50px');
    });

    it('should not let minRows exceed maxRows', async () => {
        const { textarea } = await setup({ autosize: true, minRows: 5, maxRows: 3 });

        expect(textarea.style.minHeight).toBe('calc(3lh + 22px)');
        expect(textarea.style.maxHeight).toBe('calc(3lh + 22px)');
    });

    describe('when the padding or border changes after the first render', () => {
        const originalResizeObserver = (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
        let notifyResize: (() => void) | undefined;
        let disconnected: boolean;

        beforeEach(() => {
            notifyResize = undefined;
            disconnected = false;
            // jsdom has no ResizeObserver: keep its callback to call it like the browser does on a size change.
            (globalThis as { ResizeObserver?: unknown }).ResizeObserver = class {
                constructor(callback: () => void) {
                    notifyResize = callback;
                }
                observe() {}
                disconnect() {
                    disconnected = true;
                }
            };
        });

        afterEach(() => {
            (globalThis as { ResizeObserver?: unknown }).ResizeObserver = originalResizeObserver;
        });

        it('should compute the row limits again', async () => {
            const { textarea } = await setup({ autosize: true, minRows: 2, maxRows: 3 });
            expect(textarea.style.maxHeight).toBe('calc(3lh + 22px)');

            // e.g. a stylesheet that loads after the first render
            textarea.style.padding = '20px';
            notifyResize?.();

            expect(textarea.style.minHeight).toBe('calc(2lh + 42px)');
            expect(textarea.style.maxHeight).toBe('calc(3lh + 42px)');
        });

        it('should keep the row limits when only the content size changes', async () => {
            const { textarea } = await setup({ autosize: true, maxRows: 3 });
            textarea.style.maxHeight = 'calc(3lh + 22px)';
            const setMaxHeight = jest.spyOn(textarea.style, 'maxHeight', 'set');

            notifyResize?.();

            expect(setMaxHeight).not.toHaveBeenCalled();
        });

        it('should stop observing without row limits and on destroy', async () => {
            const { fixture, host } = await setup({ autosize: true, maxRows: 3 });
            expect(notifyResize).toBeDefined();

            host.maxRows.set(undefined);
            fixture.detectChanges();
            await fixture.whenStable();
            expect(disconnected).toBe(true);

            disconnected = false;
            host.maxRows.set(3);
            fixture.detectChanges();
            await fixture.whenStable();
            fixture.destroy();
            expect(disconnected).toBe(true);
        });
    });

    it('should leave a max-height alone that someone else changed in the meantime', async () => {
        const fixture = TestBed.createComponent(TestTextareaOwnLimitsHostComponent);
        const host = fixture.componentInstance;
        host.maxRows.set(3);
        fixture.detectChanges();
        await fixture.whenStable();
        const textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;

        textarea.style.maxHeight = '200px';
        host.autosize.set(false);
        fixture.detectChanges();
        await fixture.whenStable();

        expect(textarea.style.maxHeight).toBe('200px');
    });

    it('should not react to a plain autosize attribute, e.g. of another autosize directive', async () => {
        const fixture = TestBed.createComponent(TestForeignAutosizeHostComponent);
        fixture.detectChanges();
        await fixture.whenStable();
        const textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;

        expect(textarea.classList).not.toContain('field-sizing-content');
        expect(textarea.style.maxHeight).toBe('');
    });

    it('should ignore puibeAutosize on an input element', async () => {
        const fixture = TestBed.createComponent(TestInputHostComponent);
        fixture.detectChanges();
        await fixture.whenStable();
        const element = fixture.nativeElement.querySelector('input') as HTMLInputElement;

        expect(element.classList).not.toContain('field-sizing-content');
        expect(element.style.maxHeight).toBe('');
    });
});

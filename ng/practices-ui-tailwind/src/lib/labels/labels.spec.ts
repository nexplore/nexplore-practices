import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { PuiLabelPipe } from './label.pipe';
import { injectLabel, interpolateLabel, provideLabels, PUI_LABELS, PuiLabelsMap } from './labels';

setupZonelessTestEnv();

describe('PUI_LABELS & provideLabels', () => {
    it('interpolates {{param}} placeholders', () => {
        expect(interpolateLabel('Page {{number}} of {{total}}', { number: 2, total: 5 })).toBe('Page 2 of 5');
        expect(interpolateLabel('Hello {{missing}}', {})).toBe('Hello {{missing}}');
        expect(interpolateLabel('{{constructor}}', {})).toBe('{{constructor}}');
    });

    it('falls back to PUI_DEFAULT_LABELS without any provider', () => {
        TestBed.configureTestingModule({});
        const resolve = TestBed.runInInjectionContext(() => injectLabel());
        expect(resolve('Practices.Labels_Optional')).toBe('optional');
        expect(resolve('Practices.Labels_Table_NumberOfEntries', { count: 4 })).toBe('Entries loaded (4)');
    });

    it('resolves common validation errors without a translation provider and keeps app overrides', () => {
        TestBed.configureTestingModule({
            providers: [provideLabels({ 'Messages.Validation_Email': 'Check the email address.' })],
        });
        const resolve = TestBed.inject(PUI_LABELS)();
        expect(resolve('Messages.Validation_Required')).toBe('This field is required.');
        expect(resolve('Messages.Validation_Minlength', { requiredLength: 3 })).toBe('Enter at least 3 characters.');
        expect(resolve('Messages.Validation_Min', { min: 0 })).toBe('Enter a value of at least 0.');
        expect(resolve('Messages.Validation_Email')).toBe('Check the email address.');
    });

    it('merges static partial overrides while keeping parent defaults', () => {
        TestBed.configureTestingModule({
            providers: [provideLabels({ 'Practices.Labels_Cancel': 'Dismiss' })],
        });
        const resolve = TestBed.inject(PUI_LABELS)();
        expect(resolve('Practices.Labels_Cancel')).toBe('Dismiss');
        expect(resolve('Practices.Labels_Save')).toBe('Save');
    });

    it('uses only declared labels, including custom keys that match object properties', async () => {
        const overrides = signal<PuiLabelsMap>({});
        @Component({
            changeDetection: ChangeDetectionStrategy.OnPush,
            imports: [PuiLabelPipe],
            providers: [provideLabels(overrides)],
            template: `{{ 'constructor' | puiLabel: { count: 2 } }} / {{ 'toString' | puiLabel }}`,
        })
        class HostComponent {}

        TestBed.configureTestingModule({ providers: [provideLabels({})] });
        const fixture = TestBed.createComponent(HostComponent);
        await fixture.whenStable();
        expect(fixture.nativeElement.textContent).toBe('constructor / toString');
        overrides.set({ ['constructor']: 'Total {{count}}', ['toString']: 'Text' });
        await fixture.whenStable();
        expect(fixture.nativeElement.textContent).toBe('Total 2 / Text');
    });

    it('updates templates reactively when a signal label map changes', async () => {
        const labels = signal<PuiLabelsMap>({ 'Practices.Labels_Save': 'Save' });

        @Component({
            changeDetection: ChangeDetectionStrategy.OnPush,
            imports: [PuiLabelPipe],
            template: `<span id="save">{{ 'Practices.Labels_Save' | puiLabel }}</span>
                <span id="count">{{ 'Practices.Labels_Table_NumberOfEntries' | puiLabel: { count: 3 } }}</span>`,
        })
        class HostComponent {}

        TestBed.configureTestingModule({
            providers: [provideLabels(labels)],
        });

        const fixture = TestBed.createComponent(HostComponent);
        await fixture.whenStable();
        expect(fixture.nativeElement.querySelector('#save').textContent).toBe('Save');
        expect(fixture.nativeElement.querySelector('#count').textContent).toBe('Entries loaded (3)');

        labels.set({ 'Practices.Labels_Save': 'Speichern' });
        await fixture.whenStable();
        expect(fixture.nativeElement.querySelector('#save').textContent).toBe('Speichern');
    });

    it('supports subtree overrides that fall back to root labels', async () => {
        @Component({
            selector: 'test-child',
            changeDetection: ChangeDetectionStrategy.OnPush,
            imports: [PuiLabelPipe],
            providers: [provideLabels({ 'Practices.Labels_Save': 'Apply' })],
            template: `<span id="child-save">{{ 'Practices.Labels_Save' | puiLabel }}</span>
                <span id="child-cancel">{{ 'Practices.Labels_Cancel' | puiLabel }}</span>`,
        })
        class ChildComponent {}

        @Component({
            changeDetection: ChangeDetectionStrategy.OnPush,
            imports: [PuiLabelPipe, ChildComponent],
            template: `<span id="root-save">{{ 'Practices.Labels_Save' | puiLabel }}</span
                ><test-child />`,
        })
        class RootComponent {}

        TestBed.configureTestingModule({
            providers: [provideLabels({ 'Practices.Labels_Cancel': 'Abort' })],
        });

        const fixture = TestBed.createComponent(RootComponent);
        await fixture.whenStable();

        expect(fixture.nativeElement.querySelector('#root-save').textContent).toBe('Save');
        expect(fixture.nativeElement.querySelector('#child-save').textContent).toBe('Apply');
        expect(fixture.nativeElement.querySelector('#child-cancel').textContent).toBe('Abort');
    });
});

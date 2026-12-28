import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from '@jest/globals';
import { PUI_DEFAULT_LABELS, PUI_LABELS, PUI_LOCALE, PuiLabelPipe } from '@nexplore/practices-ui-tailwind';
import { provideTranslateLoader, provideTranslateService, TranslateService } from '@ngx-translate/core';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { PRACTICES_TAILWIND_TRANSLATIONS, PracticesTailwindTranslateLoader, provideTranslateLabels } from './index';

setupZonelessTestEnv();

describe('@nexplore/practices-ui-tailwind/translate', () => {
    it('serves English and German translation tables with identical keys', () => {
        for (const table of Object.values(PRACTICES_TAILWIND_TRANSLATIONS)) {
            const keys = Object.entries(table).flatMap(([namespace, values]) =>
                Object.keys(values).map((key) => `${namespace}.${key}`)
            );
            expect(keys.sort()).toEqual(Object.keys(PUI_DEFAULT_LABELS).sort());
        }
    });

    it.each([
        ['en', 'Entries loaded (1)'],
        ['de', 'Geladene Einträge (1)'],
    ])('announces a single loaded row in %s without a plural noun after the number', (lang, expected) => {
        TestBed.configureTestingModule({
            providers: [
                provideTranslateService({ lang, loader: provideTranslateLoader(PracticesTailwindTranslateLoader) }),
                provideTranslateLabels(),
            ],
        });
        const resolve = TestBed.inject(PUI_LABELS)();
        expect(resolve('Practices.Labels_Table_NumberOfEntries', { count: 1 })).toBe(expected);
    });

    it('bridges TranslateService to PUI_LABELS and PUI_LOCALE reactively', () => {
        TestBed.configureTestingModule({
            providers: [
                provideTranslateService({
                    lang: 'en',
                    fallbackLang: 'en',
                    loader: provideTranslateLoader(PracticesTailwindTranslateLoader),
                }),
                provideTranslateLabels(),
            ],
        });

        const translate = TestBed.inject(TranslateService);
        const labels = TestBed.inject(PUI_LABELS);
        const locale = TestBed.inject(PUI_LOCALE);

        expect(labels()('Practices.Labels_Save')).toBe('Save');
        expect(labels()('Messages.Validation_Required')).toBe('This field is required.');
        expect(locale()).toBe('en');

        void translate.use('de');
        expect(labels()('Practices.Labels_Save')).toBe('Speichern');
        expect(labels()('Messages.Validation_Required')).toBe('Dieses Feld ist erforderlich.');
        expect(labels()('Messages.Validation_Max', { max: 12 })).toBe('Der Höchstwert beträgt 12.');
        expect(locale()).toBe('de');

        // Untranslated key falls back cleanly to PUI_DEFAULT_LABELS or the raw key
        expect(labels()('Custom.UntranslatedKey')).toBe('Custom.UntranslatedKey');
    });

    it('refreshes a constant pipe input and follows the fallback until a language is selected', async () => {
        @Component({
            changeDetection: ChangeDetectionStrategy.OnPush,
            imports: [PuiLabelPipe],
            template: `{{ 'Practices.Labels_Save' | puiLabel }}`,
        })
        class HostComponent {}
        TestBed.configureTestingModule({
            providers: [
                provideTranslateService({ loader: provideTranslateLoader(PracticesTailwindTranslateLoader) }),
                provideTranslateLabels(),
            ],
        });
        const translate = TestBed.inject(TranslateService);
        const locale = TestBed.inject(PUI_LOCALE);
        const fixture = TestBed.createComponent(HostComponent);
        await fixture.whenStable();
        expect(locale()).toBe('en-US');
        expect(fixture.nativeElement.textContent).toBe('Save');

        void translate.setFallbackLang('de');
        await fixture.whenStable();
        expect(locale()).toBe('de');
        expect(fixture.nativeElement.textContent).toBe('Speichern');

        void translate.use('en');
        await fixture.whenStable();
        expect(locale()).toBe('en');
        expect(fixture.nativeElement.textContent).toBe('Save');
    });
});

import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from '@jest/globals';
import { PUI_DEFAULT_LABELS, PUI_LABELS, PUI_LOCALE } from '@nexplore/practices-ui-tailwind';
import { provideTranslateLoader, provideTranslateService, TranslateService } from '@ngx-translate/core';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import {
    PRACTICES_TAILWIND_TRANSLATIONS,
    PracticesTailwindTranslateLoader,
    provideTranslateLabels,
} from './index';

setupZonelessTestEnv();

describe('@nexplore/practices-ui-tailwind/translate', () => {
    it('serves English and German translation tables with identical keys', () => {
        expect(Object.keys(PRACTICES_TAILWIND_TRANSLATIONS.en.Practices).sort()).toEqual(
            Object.keys(PRACTICES_TAILWIND_TRANSLATIONS.de.Practices).sort(),
        );
        expect(Object.keys(PRACTICES_TAILWIND_TRANSLATIONS.en.Practices).length).toBe(
            Object.keys(PUI_DEFAULT_LABELS).length,
        );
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
        expect(locale()).toBe('en');

        void translate.use('de');
        expect(labels()('Practices.Labels_Save')).toBe('Speichern');
        expect(locale()).toBe('de');

        // Untranslated key falls back cleanly to PUI_DEFAULT_LABELS or the raw key
        expect(labels()('Custom.UntranslatedKey')).toBe('Custom.UntranslatedKey');
    });
});

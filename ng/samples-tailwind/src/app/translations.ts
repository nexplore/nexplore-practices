import { PRACTICES_TAILWIND_TRANSLATIONS, provideTranslateLabels } from '@nexplore/practices-ui-tailwind/translate';
import { provideTranslateLoader, provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';

export const guideLanguages = { de: 'de-ch', fr: 'fr-ch', en: 'en-us' };

/** Keep the selected language when a different guide route creates a new shell. */
export function provideGuideTranslations() {
    return [
        provideTranslateService({
            lang: guideLanguages.en,
            fallbackLang: guideLanguages.en,
            loader: provideTranslateLoader(() => ({
                getTranslation: (lang) =>
                    of(
                        lang === guideLanguages.de ? germanTranslations : lang === guideLanguages.en ? translations : {}
                    ),
            })),
        }),
        provideTranslateLabels(),
    ];
}

const testTranslations = {
    Base: {
        Sample_Title: 'Sample Title',
        Sample_Foo: 'Foo',
        Sample_Bar: 'Bar',
    },
    Other: {
        Sample_Foo: 'Foo (From "Other.Sample_Foo")',
    },
    Fallback: {
        Sample_Foo: 'Foo (From "Fallback.Sample_Foo")',
        Sample_Bar: 'Bar (From "Fallback.Sample_Bar")',
    },
};

export const germanTranslations = {
    ...testTranslations,
    ...PRACTICES_TAILWIND_TRANSLATIONS.de,
    Messages: {
        ...PRACTICES_TAILWIND_TRANSLATIONS.de.Messages,
        Validation_NotBob: 'Geben Sie «bob» ein.',
        Validation_Confirmation: 'Bestätigen Sie Ihre Auswahl, um fortzufahren.',
        Validation_AvailableOption: 'Nur Option 2 ist verfügbar.',
        Validation_SvNumberMustHave13Digits: 'Die SV-Nummer muss 13 Stellen haben.',
        Validation_SvNumberIsNotValid: 'Geben Sie eine gültige SV-Nummer ein.',
    },
    PageTitles: {
        FormElements: 'Form elements',
        FormWithHideInvalid: 'Form (with hide-invalid if untouched)',
        ExpansionPanels: 'Expansion panels',
        Tables: 'Tables',
        TablesInfiniteScrolling: 'Tables with infinite scrolling',
        RadioButtons: 'Radio buttons',
        Checkboxes: 'Checkboxes',
        Breadcrumb: 'Breadcrumbs',
        Toasts: 'Toasts',
        Popups: 'Popups',
        Tabs: 'Tabs',
        Buttons: 'Buttons',
        Misc: 'Misc',
        StatusHub: 'StatusHub',
    },
};

export const translations = {
    ...testTranslations,
    ...PRACTICES_TAILWIND_TRANSLATIONS.en,
    PageTitles: germanTranslations.PageTitles,
    Messages: {
        ...PRACTICES_TAILWIND_TRANSLATIONS.en.Messages,
        Validation_NotBob: 'Enter “bob”.',
        Validation_Confirmation: 'Confirm your choice to continue.',
        Validation_AvailableOption: 'Only option 2 is available.',
        Validation_SvNumberMustHave13Digits: 'Enter a 13-digit social security number.',
        Validation_SvNumberIsNotValid: 'Enter a valid social security number.',
    },
};

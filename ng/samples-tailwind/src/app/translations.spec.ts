import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { expect, it } from '@jest/globals';
import { providePractices } from '@nexplore/practices-ui';
import { PUI_LABELS, PuiLabelPipe } from '@nexplore/practices-ui-tailwind';
import { TranslateService } from '@ngx-translate/core';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { AppComponent } from './app.component';
import { MiscComponent } from './practices-ui-tailwind-samples/misc/misc.component';
import { guideLanguages, provideGuideTranslations } from './translations';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

it('uses the packaged count and validation messages alongside the guide examples', () => {
    TestBed.configureTestingModule({ providers: [provideGuideTranslations()] });
    const labels = TestBed.inject(PUI_LABELS);
    const language = TestBed.inject(TranslateService);
    expect(labels()('Messages.Validation_Minlength', { requiredLength: 3 })).toBe('Enter at least 3 characters.');
    expect(labels()('Messages.Validation_Confirmation')).toBe('Confirm your choice to continue.');
    void language.use(guideLanguages.de);
    expect(labels()('Practices.Labels_Table_NumberOfEntries', { count: 1 })).toBe('Geladene Einträge (1)');
    expect(labels()('Messages.Validation_Minlength', { requiredLength: 3 })).toBe(
        'Geben Sie mindestens 3 Zeichen ein.'
    );
    expect(labels()('Messages.Validation_Confirmation')).toBe('Bestätigen Sie Ihre Auswahl, um fortzufahren.');
});

it('updates the active menu language and keeps translated labels when the guide shell is recreated', async () => {
    TestBed.configureTestingModule({
        providers: [provideRouter([]), provideGuideTranslations(), providePractices()],
    }).overrideComponent(AppComponent, {
        set: {
            imports: [PuiLabelPipe],
            template: `{{ 'Practices.Labels_Save' | puiLabel }}`,
        },
    });
    const portal = TestBed.createComponent(AppComponent);
    await portal.whenStable();
    expect(portal.componentInstance.isLanguageActive('en')).toBe(true);
    expect(portal.nativeElement.textContent.trim()).toBe('Save');
    portal.componentInstance.onLanguageChange('de');
    await portal.whenStable();
    expect(portal.nativeElement.textContent.trim()).toBe('Speichern');
    portal.destroy();

    const guide = TestBed.createComponent(AppComponent);
    await guide.whenStable();
    expect(guide.componentInstance.isLanguageActive('de')).toBe(true);
    expect(guide.nativeElement.textContent.trim()).toBe('Speichern');
    guide.componentInstance.onLanguageChange('fr');
    await guide.whenStable();
    expect(guide.componentInstance.isLanguageActive('fr')).toBe(true);
    expect(guide.nativeElement.textContent.trim()).toBe('Save');
});

it('renders the translation example with the standalone translate pipe', async () => {
    TestBed.configureTestingModule({ providers: [provideGuideTranslations()] });
    const fixture = TestBed.createComponent(MiscComponent);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('p').textContent).toBe('Sample Title');
});

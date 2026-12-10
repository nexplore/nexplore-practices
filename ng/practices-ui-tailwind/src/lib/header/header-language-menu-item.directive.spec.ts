import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from '@jest/globals';
import { provideTranslateService } from '@ngx-translate/core';
import { PuiFooterLanguageMenuItemDirective } from '../footer/footer-language-menu-item.directive';
import { PuiHeaderLanguageMenuItemDirective } from './header-language-menu-item.directive';

setupZonelessTestEnv();

@Component({
    imports: [PuiHeaderLanguageMenuItemDirective, PuiFooterLanguageMenuItemDirective],
    template: `
        <div>
            @for (language of languages; track language) {
                <button
                    type="button"
                    puiHeaderLanguageMenuItem
                    [language]="language"
                    [isActive]="language === current()"
                    (languageChanged)="current.set($event)"
                >
                    {{ language }}
                </button>
            }
        </div>
        <button type="button" puiFooterLanguageMenuItem language="it" (languageChanged)="current.set($event)">
            it
        </button>
    `,
})
class HostComponent {
    readonly languages = ['de', 'fr'];
    readonly current = signal('de');
}

describe('PuiHeaderLanguageMenuItemDirective', () => {
    it('emits its language on click and reflects the active state', async () => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), provideTranslateService()] });
        const fixture = TestBed.createComponent(HostComponent);
        await fixture.whenStable();

        const [de, fr, it] = Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('button'));
        expect(de.tabIndex).toBe(-1);
        expect(fr.tabIndex).toBe(0);
        expect(fr.getAttribute('lang')).toBe('fr');

        fr.click();
        await fixture.whenStable();
        expect(fixture.componentInstance.current()).toBe('fr');
        expect(de.tabIndex).toBe(0);
        expect(fr.tabIndex).toBe(-1);
        expect(fr.classList).toContain('pui-header-language-menu-item');
        expect(fr.getAttribute('data-state')).toBe('active');

        it.click();
        expect(fixture.componentInstance.current()).toBe('it');
    });

    it('renders a separator between the items', async () => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), provideTranslateService()] });
        const fixture = TestBed.createComponent(HostComponent);
        await fixture.whenStable();

        expect(fixture.nativeElement.querySelector('div')!.textContent.replace(/\s/g, '')).toBe('de|fr');
    });
});

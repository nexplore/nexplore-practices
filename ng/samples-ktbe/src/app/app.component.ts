import { AsyncPipe } from '@angular/common';
import { Component, Injector, ChangeDetectionStrategy, inject } from '@angular/core';
import { NavigationStart, Router, RouterLink, RouterOutlet } from '@angular/router';
import { TitleService } from '@nexplore/practices-ui';
import {
    PuibeFooterComponent,
    PuibeFooterCopyrightDirective,
    PuibeFooterDirective,
    PuibeFooterLanguageMenuItemDirective,
    PuibeFooterMenuItemDirective,
    PuibeGlobalDirtyGuardDirective,
    PuibeHeaderComponent,
    PuibeHeaderDirective,
    PuibeHeaderLanguageMenuItemDirective,
    PuibeHeaderMainMenuItemDirective,
    PuibeHeaderMobileMenuItemDirective,
    PuibeHeaderServiceMenuItemDirective,
    PuibeIconLoginComponent,
    PuibeIconSearchComponent,
    PuibeIconSearchMobileComponent,
    PuibeShellComponent,
    PuibeShellService,
    PuibeSidenavFooterComponent,
    PuibeSkipLinkComponent,
    PuibeStatusHubComponent,
    RouterUtilService,
} from '@nexplore/practices-ui-ktbe';
import { TranslateService } from '@ngx-translate/core';
import { debounceTime, map, startWith } from 'rxjs';
import { registerStatusForNavigation } from './practices-ui-ktbe-samples/status-hub/status.utils';
import { translations } from './translations';

@Component({
    standalone: true,
    selector: 'app-root',
    templateUrl: './app.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [
        RouterLink,
        PuibeShellComponent,
        PuibeHeaderDirective,
        PuibeHeaderComponent,
        PuibeHeaderLanguageMenuItemDirective,
        PuibeHeaderServiceMenuItemDirective,
        PuibeHeaderMainMenuItemDirective,
        PuibeHeaderMobileMenuItemDirective,
        PuibeIconSearchComponent,
        PuibeIconSearchMobileComponent,
        PuibeIconLoginComponent,
        PuibeFooterDirective,
        PuibeFooterComponent,
        PuibeSidenavFooterComponent,
        PuibeFooterCopyrightDirective,
        PuibeFooterMenuItemDirective,
        PuibeFooterLanguageMenuItemDirective,
        PuibeSkipLinkComponent,
        AsyncPipe,
        RouterOutlet,
        PuibeGlobalDirtyGuardDirective,
        PuibeStatusHubComponent,
    ],
})
export class AppComponent {
    private _translateService = inject(TranslateService);
    private _titleService = inject(TitleService);
    private _shellService = inject(PuibeShellService);

    private readonly languageKeys = { de: 'de-ch', fr: 'fr-ch', en: 'en-us' };
    public readonly availableLanguages = ['de', 'fr', 'en'];

    public openSideNav: boolean;

    public currentLang$ = this._translateService.onLangChange.pipe(
        map((l) => l.lang),
        startWith(this._translateService.getCurrentLang())
    );

    // Without the debounce we will get a `ExpressionChangedAfterItHasBeenCheckedError`
    public title$ = this._titleService.title$.pipe(debounceTime(1));

    public overrideStatusHub = false;

    constructor() {
        const router = inject(Router);
        const routerUtil = inject(RouterUtilService);
        const injector = inject(Injector);

        // The root component lives as long as the application, so its subscriptions need no teardown.
        // eslint-disable-next-line rxjs/no-ignored-subscription -- completes when the translations are loaded
        this._translateService.use(this.languageKeys.en).subscribe();
        void this._translateService.setFallbackLang(this.languageKeys.en);
        this._translateService.setTranslation(this.languageKeys.en, translations);

        // eslint-disable-next-line rxjs/no-ignored-subscription -- root component, lives as long as the application
        this._titleService.title$.subscribe((t) => console.log('🎉Title Updated: ' + t));

        // eslint-disable-next-line rxjs/no-ignored-subscription -- root component, lives as long as the application
        router.events.subscribe((ev) => {
            if (ev instanceof NavigationStart) {
                // This method registers status for navigation events
                registerStatusForNavigation(ev, injector);

                // This is an example how to redirect to absolute urls. TODO: Provide some kind of generic service/interceptor
                const tail = routerUtil.getRoutesForUrl(ev.url, router.config, { fullMatch: true }).slice(-1)[0];
                if (
                    tail &&
                    tail.redirectTo &&
                    typeof tail.redirectTo === 'string' &&
                    tail.redirectTo.startsWith('http')
                ) {
                    window.open(tail.redirectTo);
                }
            }
        });
    }

    public isLanguageActive(language: string): boolean {
        return this._translateService.getCurrentLang() === this.languageKeys[language.toLowerCase()];
    }

    public onLanguageChange(language: string) {
        // eslint-disable-next-line rxjs/no-ignored-subscription -- completes when the translations are loaded
        this._translateService.use(this.languageKeys[language.toLowerCase()]).subscribe();
    }

    public onClick() {
        console.log('clicked');
    }

    public onClickMainMenu() {
        // Opens current route by default (in mobile view only opens the main menu)
        this._shellService.openRouteInSideMenu({ routePath: [] });
    }
}

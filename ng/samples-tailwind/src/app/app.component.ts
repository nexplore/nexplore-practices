import { PuiStatusHubComponent } from '@nexplore/practices-ui-tailwind/status';
import { AsyncPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Component, Injector, inject } from '@angular/core';
import { ActivatedRoute, NavigationStart, Router, RouterLink } from '@angular/router';
import { GuideComponent } from './guide/guide.component';
import { ChatLauncher } from './agent-chat/chat-launcher';
import { Related } from './guide/related';
import { TitleService } from '@nexplore/practices-ui';
import {
    PuiFeedbackTriggerDirective,
    PuiIconComponent,
    PuiSkipLinkComponent,
    RouterUtilService,
} from '@nexplore/practices-ui-tailwind';
import {
    PuiFooterComponent,
    PuiFooterCopyrightDirective,
    PuiFooterDirective,
    PuiFooterLanguageMenuItemDirective,
    PuiFooterMenuItemDirective,
    PuiHeaderComponent,
    PuiHeaderDirective,
    PuiHeaderLanguageMenuItemDirective,
    PuiHeaderMainMenuItemDirective,
    PuiHeaderServiceMenuItemDirective,
    PuiShellComponent,
    PuiShellService,
    PuiSidenavFooterComponent,
} from '@nexplore/practices-ui-tailwind/portal';
import { TranslateService } from '@ngx-translate/core';
import { debounceTime, map, startWith } from 'rxjs';
import { registerStatusForNavigation } from './practices-ui-tailwind-samples/status-hub/status.utils';
import { germanTranslations, translations } from './translations';

@Component({
    standalone: true,
    selector: 'app-portal-examples',
    templateUrl: './app.component.html',
    imports: [
        RouterLink,
        PuiShellComponent,
        PuiHeaderDirective,
        PuiHeaderComponent,
        PuiHeaderLanguageMenuItemDirective,
        PuiHeaderServiceMenuItemDirective,
        PuiHeaderMainMenuItemDirective,
        PuiFeedbackTriggerDirective,
        PuiIconComponent,
        PuiFooterDirective,
        PuiFooterComponent,
        PuiSidenavFooterComponent,
        PuiFooterCopyrightDirective,
        PuiFooterMenuItemDirective,
        PuiFooterLanguageMenuItemDirective,
        PuiSkipLinkComponent,
        AsyncPipe,
        GuideComponent,
        ChatLauncher,
        Related,
        PuiStatusHubComponent,
    ],
})
export class AppComponent {
    readonly portal = inject(ActivatedRoute).snapshot.data.portal === true;
    private _translateService = inject(TranslateService);
    private _titleService = inject(TitleService);
    private _shellService = inject(PuiShellService);

    private readonly languageKeys = { de: 'de-ch', fr: 'fr-ch', en: 'en-us' };
    readonly availableLanguages = ['de', 'fr', 'en'];

    openSideNav: boolean;

    currentLang$ = this._translateService.onLangChange.pipe(
        map((l) => l.lang),
        startWith(this._translateService.currentLang)
    );

    // Without the debounce we will get a `ExpressionChangedAfterItHasBeenCheckedError`
    title$ = this._titleService.title$.pipe(debounceTime(1));

    overrideStatusHub = false;

    constructor() {
        const router = inject(Router);
        const routerUtil = inject(RouterUtilService);
        const injector = inject(Injector);

        this._translateService.use(this.languageKeys.en).subscribe();
        this._translateService.setDefaultLang(this.languageKeys.en).subscribe();
        this._translateService.setTranslation(this.languageKeys.en, translations);
        this._translateService.setTranslation(this.languageKeys.de, germanTranslations);

        router.events.pipe(takeUntilDestroyed()).subscribe((ev) => {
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

    isLanguageActive(language: string): boolean {
        return this._translateService.currentLang === this.languageKeys[language.toLowerCase()];
    }

    onLanguageChange(language: string) {
        this._translateService.use(this.languageKeys[language.toLowerCase()]).subscribe();
    }

    onClick() {
        console.log('clicked');
    }

    onClickMainMenu() {
        // Opens current route by default (in mobile view only opens the main menu)
        this._shellService.openRouteInSideMenu({ routePath: [] });
    }
}

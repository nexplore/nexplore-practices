import { registerLocaleData } from '@angular/common';
import localeDECH from '@angular/common/locales/de-CH';
import { inject, LOCALE_ID, provideAppInitializer, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideConsoleLogging } from '@nexplore/practices-ng-logging';
import { providePractices } from '@nexplore/practices-ui';
import { providePracticesTailwind } from '@nexplore/practices-ui-tailwind';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';

import { removeValidatorsOnReadonlyFieldsBehavior } from '@nexplore/practices-ng-forms';
import { AppComponent } from './app/app.component';
import { APP_ROUTES } from './app/app.routes';

registerLocaleData(localeDECH);

bootstrapApplication(AppComponent, {
    providers: [
        provideZonelessChangeDetection(),
        { provide: LOCALE_ID, useValue: 'de-ch' },
        provideAppInitializer(() => inject(TranslateService).use('de-ch')),
        provideConsoleLogging(),
        provideRouter(APP_ROUTES),
        provideTranslateService(),
        providePractices({
            rewriteResourceConfig: {
                rewriteTypeConfig: {
                    Base: {
                        rewriteTo: 'Other',
                        fallbackTo: 'Fallback',
                    },
                },
            },
            titleServiceConfig: {
                titleTransformer: (title) => title + ' | Samples',
                autoSetBreadcrumbTitle: true,
                localize: true,
            },
        }),
        providePracticesTailwind({
            forms: {
                behaviors: [removeValidatorsOnReadonlyFieldsBehavior()],
            },
        }),
    ],
});

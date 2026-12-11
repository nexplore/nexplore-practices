import { registerLocaleData } from '@angular/common';
import localeDECH from '@angular/common/locales/de-CH';
import { inject, LOCALE_ID, provideAppInitializer, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideConsoleLogging } from '@nexplore/practices-ng-logging';
import { providePractices } from '@nexplore/practices-ui';
import { providePracticesTailwind } from '@nexplore/practices-ui-tailwind';
import { provideLucideIcons } from '@nexplore/practices-ui-tailwind/icons-lucide';
import { provideTranslateLabels } from '@nexplore/practices-ui-tailwind/translate';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';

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
        provideTranslateLabels(),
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
            icons: provideLucideIcons(),
            selection: {
                defaultSelectionComparisonKey: (item: unknown) =>
                    item != null && typeof item === 'object' && 'id' in item ? (item as { id: unknown }).id : item,
            },
        }),
    ],
});

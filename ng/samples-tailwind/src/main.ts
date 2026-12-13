import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import localeDECH from '@angular/common/locales/de-CH';
import {
    ChangeDetectionStrategy,
    Component,
    inject,
    LOCALE_ID,
    provideAppInitializer,
    provideZonelessChangeDetection,
} from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, RouterOutlet, withViewTransitions } from '@angular/router';
import { provideConsoleLogging } from '@nexplore/practices-ng-logging';
import { PuiGlobalDirtyGuardDirective } from '@nexplore/practices-ng-dirty-guard';
import { providePractices } from '@nexplore/practices-ui';
import {
    feedbackHttpInterceptor,
    provideIcons,
    providePracticesTailwind,
    PuiFeedbackComponent,
    PuiFeedbackController,
    PuiFeedbackPartDirective,
    PuiFeedbackTriggerDirective,
    PuiIconComponent,
} from '@nexplore/practices-ui-tailwind';
import { sampleFeedback } from './app/feedback';
import { provideLucideIcons } from '@nexplore/practices-ui-tailwind/icons-lucide';
import { provideTranslateLabels } from '@nexplore/practices-ui-tailwind/translate';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';

import { APP_ROUTES } from './app/app.routes';
import { Appearance } from './app/appearance';

registerLocaleData(localeDECH);

try {
    document.documentElement.dataset.experience =
        localStorage.getItem('guide-experience') === 'desktop' ? 'desktop' : 'touch';
} catch {
    document.documentElement.dataset.experience = 'touch';
}

@Component({
    selector: 'app-root',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RouterOutlet, PuiGlobalDirtyGuardDirective, PuiFeedbackComponent, PuiFeedbackPartDirective, PuiFeedbackTriggerDirective, PuiIconComponent],
    template: `<router-outlet puiGlobalDirtyGuard />
        <button type="button" class="sample-feedback" puiFeedbackTrigger aria-label="Feedback" title="Feedback">
            <pui-icon name="feedback" size="s" />
        </button>
        @defer (when feedback && feedback.phase() !== 'idle') {
            <pui-feedback><ng-template puiFeedbackPart="trigger" /></pui-feedback>
        }`,
})
class SampleRootComponent {
    readonly feedback = inject(PuiFeedbackController, { optional: true });
}

bootstrapApplication(SampleRootComponent, {
    providers: [
        provideZonelessChangeDetection(),
        provideAppInitializer(() => { inject(Appearance); }),
        { provide: LOCALE_ID, useValue: 'de-ch' },
        provideAppInitializer(() => inject(TranslateService).use('de-ch')),
        provideConsoleLogging(),
        provideHttpClient(withInterceptors([feedbackHttpInterceptor])),
        sampleFeedback,
        provideRouter(
            APP_ROUTES,
            withViewTransitions({
                skipInitialTransition: true,
                onViewTransitionCreated: ({ transition, from, to }) => {
                    if (from.firstChild?.routeConfig === to.firstChild?.routeConfig) transition.types?.add('selection');
                },
            }),
        ),
        provideTranslateService(),
        provideTranslateLabels(),
        provideIcons({
            feedback: '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M7 3h10a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-7l-6 4v-5a4 4 0 0 1-1-3V7a4 4 0 0 1 4-4Z"/><path d="M8 9h8M8 13h5"/></svg>',
        }),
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

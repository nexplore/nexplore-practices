import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import localeEnCH from '@angular/common/locales/en-CH';
import { ChangeDetectionStrategy, Component, inject, provideAppInitializer } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, RouterOutlet, withViewTransitions } from '@angular/router';
import { provideConsoleLogging } from '@nexplore/practices-ng-logging';
import { PuiGlobalDirtyGuardDirective } from '@nexplore/practices-ng-dirty-guard';
import { providePractices } from '@nexplore/practices-ui';
import {
    feedbackHttpInterceptor,
    provideIcons,
    providePracticesTailwind,
    PuiActionConfirmComponent,
    PuiFeedbackComponent,
    PuiFeedbackController,
    PuiFeedbackPartDirective,
} from '@nexplore/practices-ui-tailwind';
import { sampleFeedback } from './app/feedback';
import { providePuiWebMcp } from '@nexplore/practices-ui-tailwind/agent/webmcp';
import { viewProviders, webMcpEnabled } from './app/agent/shared';
import { provideTranslateLabels } from '@nexplore/practices-ui-tailwind/translate';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';

import { APP_ROUTES } from './app/app.routes';
import { Appearance } from './app/appearance';
import { ChatWorkspace } from './app/agent-chat/chat-workspace';

registerLocaleData(localeEnCH);

try {
    const layout = localStorage.getItem('guide-experience');
    document.documentElement.dataset.layout =
        layout === 'desktop' || layout === 'top' || layout === 'workpanes' ? layout : 'touch';
} catch {
    document.documentElement.dataset.layout = 'touch';
}

@Component({
    selector: 'app-root',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        RouterOutlet,
        ChatWorkspace,
        PuiActionConfirmComponent,
        PuiGlobalDirtyGuardDirective,
        PuiFeedbackComponent,
        PuiFeedbackPartDirective,
    ],
    template: `<app-chat-workspace><router-outlet puiGlobalDirtyGuard /></app-chat-workspace>
        <pui-action-confirm />
        @defer (when feedback && feedback.phase() !== 'idle') {
            <pui-feedback><ng-template puiFeedbackPart="trigger" /></pui-feedback>
        }`,
})
class SampleRootComponent {
    readonly feedback = inject(PuiFeedbackController, { optional: true });
}

bootstrapApplication(SampleRootComponent, {
    providers: [
        ...viewProviders(),
        providePuiWebMcp({ enabled: webMcpEnabled }),
        provideAppInitializer(() => {
            inject(Appearance);
        }),
        provideAppInitializer(() => inject(TranslateService).use('en-us')),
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
            })
        ),
        provideTranslateService(),
        provideTranslateLabels(),
        provideIcons({
            'agent-chat':
                '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M8 19l-5 3 1.3-5A9 9 0 1 1 8 19Z"/><path d="M8 10h8M8 14h5"/></svg>',
            feedback:
                '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M7 3h10a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-7l-6 4v-5a4 4 0 0 1-1-3V7a4 4 0 0 1 4-4Z"/><path d="M8 9h8M8 13h5"/></svg>',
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
                titleTransformer: (title) => `Early preview · ${title} | Practices UI`,
                autoSetBreadcrumbTitle: true,
                localize: true,
            },
        }),
        providePracticesTailwind({
            selection: {
                defaultSelectionComparisonKey: (item: unknown) =>
                    item != null && typeof item === 'object' && 'id' in item ? (item as { id: unknown }).id : item,
            },
        }),
    ],
});

import { APP_BASE_HREF, registerLocaleData } from '@angular/common';
import localeEnCH from '@angular/common/locales/en-CH';
import { ApplicationConfig, DOCUMENT, inject, provideAppInitializer } from '@angular/core';
import { provideRouter, Router, withDisabledInitialNavigation } from '@angular/router';
import { provideMcpAppBridge } from '@nexplore/practices-ui-tailwind/mcp-app';
import { viewProviders } from '../../src/app/agent/shared';
import { toolRoutes } from '../../src/app/agent/generated/tool-routes';

registerLocaleData(localeEnCH);
export const appConfig: ApplicationConfig = {
    providers: [
        ...viewProviders(),
        { provide: APP_BASE_HREF, useValue: '/' },
        provideRouter(toolRoutes, withDisabledInitialNavigation()),
        provideMcpAppBridge({ name: 'Practices UI', version: '1.0.0', webMcpBridge: false }),
        provideAppInitializer(() => {
            const view = inject(DOCUMENT).querySelector<HTMLMetaElement>('meta[name="tool-view"]')?.content;
            const route = toolRoutes.find((item) => item.path === view);
            if (route) void inject(Router).navigateByUrl('/' + route.path, { skipLocationChange: true });
        }),
    ],
};

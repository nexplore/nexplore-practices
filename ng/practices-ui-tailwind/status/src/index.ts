import { DestroyRef, inject, provideEnvironmentInitializer } from '@angular/core';
import { StatusHubService } from '@nexplore/practices-ng-status';
import { PuiToastService } from '@nexplore/practices-ui-tailwind';
export * from './lib/status-hub/status-hub.component';
export * from './lib/status-hub/status-error.directive';
export function provideStatusToasts() {
    return provideEnvironmentInitializer(() => {
        const hub = inject(StatusHubService);
        const toasts = inject(PuiToastService);
        const seen = new WeakSet<object>();
        const events = hub.getLatestStatusEventsWithConfig$(hub.config).subscribe((batch) => {
            for (const event of batch) {
                if (seen.has(event)) continue;
                seen.add(event);
                const error = event.error;
                const message =
                    error && typeof error === 'object' && 'message' in error ? error.message : error || event.success;
                if (typeof message === 'string') toasts.show(message, { group: error ? 'error' : 'success' });
            }
        });
        inject(DestroyRef).onDestroy(() => events.unsubscribe());
    });
}

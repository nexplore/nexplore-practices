import {
    ApplicationRef,
    createComponent,
    DestroyRef,
    EnvironmentInjector,
    inject,
    makeEnvironmentProviders,
    provideAppInitializer,
} from '@angular/core';
import { PuiFeedbackController } from './controller';
import { PUI_FEEDBACK_HTTP } from './sources';
import {
    PUI_FEEDBACK_SINKS,
    PUI_FEEDBACK_SOURCES,
    PuiFeedbackBuffer,
    PuiFeedbackContextSource,
    PuiFeedbackSink,
} from './contracts';

export interface PuiFeedbackOptions {
    enabled: boolean;
    sinks?: PuiFeedbackSink[];
    sources?: PuiFeedbackContextSource[];
    shortcut?: (event: KeyboardEvent) => boolean;
    host?: 'floating' | 'custom';
}
export function provideFeedback(options: PuiFeedbackOptions) {
    if (options.enabled !== true) return makeEnvironmentProviders([]);
    return makeEnvironmentProviders([
        PuiFeedbackController,
        { provide: PUI_FEEDBACK_HTTP, useFactory: () => new PuiFeedbackBuffer() },
        { provide: PUI_FEEDBACK_SINKS, useValue: options.sinks ?? [] },
        { provide: PUI_FEEDBACK_SOURCES, useValue: options.sources ?? [] },
        provideAppInitializer(() => {
            if (typeof document === 'undefined') return;
            const controller = inject(PuiFeedbackController);
            const destroy = inject(DestroyRef);
            if (options.shortcut) {
                const key = (event: KeyboardEvent) => {
                    if (!event.isComposing && options.shortcut?.(event) && controller.phase() === 'idle') {
                        event.preventDefault();
                        controller.open();
                    }
                };
                document.addEventListener('keydown', key, true);
                destroy.onDestroy(() => document.removeEventListener('keydown', key, true));
            }
            if (options.host === 'custom') return;
            const environmentInjector = inject(EnvironmentInjector);
            const app = inject(ApplicationRef);
            void import('./flow').then(({ PuiFeedbackComponent }) => {
                if (destroy.destroyed) return;
                const ref = createComponent(PuiFeedbackComponent, { environmentInjector });
                const element = ref.location.nativeElement as HTMLElement;
                document.body.append(element);
                app.attachView(ref.hostView);
                ref.changeDetectorRef.detectChanges();
                destroy.onDestroy(() => {
                    ref.destroy();
                    element.remove();
                });
            });
        }),
    ]);
}

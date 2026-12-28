import {
    afterNextRender,
    ApplicationRef,
    createComponent,
    DestroyRef,
    DOCUMENT,
    EnvironmentInjector,
    inject,
    makeEnvironmentProviders,
    provideAppInitializer,
} from '@angular/core';
import { PuiFeedbackController } from './controller';
import { PuiFeedbackComponent } from './flow';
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
            const doc = inject(DOCUMENT);
            const controller = inject(PuiFeedbackController);
            const destroy = inject(DestroyRef);
            if (options.shortcut) {
                const key = (event: KeyboardEvent) => {
                    if (!event.isComposing && options.shortcut?.(event) && controller.phase() === 'idle') {
                        event.preventDefault();
                        controller.open();
                    }
                };
                doc.addEventListener('keydown', key, true);
                destroy.onDestroy(() => doc.removeEventListener('keydown', key, true));
            }
            if (options.host === 'custom') return;
            const environmentInjector = inject(EnvironmentInjector);
            const app = inject(ApplicationRef);
            afterNextRender(() => {
                const ref = createComponent(PuiFeedbackComponent, { environmentInjector });
                const element = ref.location.nativeElement as HTMLElement;
                doc.body.append(element);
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

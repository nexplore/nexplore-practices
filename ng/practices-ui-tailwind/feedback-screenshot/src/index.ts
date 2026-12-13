import { Provider } from '@angular/core';
import {
    feedbackBounds,
    feedbackWebp,
    PUI_FEEDBACK_PRIVATE,
    PUI_FEEDBACK_SCREENSHOT,
    PuiFeedbackScreenshotProvider,
} from '@nexplore/practices-ui-tailwind';

export function domFeedbackScreenshot(): PuiFeedbackScreenshotProvider {
    return {
        previewOnPick: true,
        async capture(target) {
            try {
                const { domToCanvas } = await import('modern-screenshot');
                const rect = feedbackBounds(target);
                if (!rect.width || !rect.height || (target instanceof Element && target.closest(PUI_FEEDBACK_PRIVATE)))
                    return null;
                const element = target instanceof Element ? target : document.body;
                const box = element.getBoundingClientRect();
                const canvas = await domToCanvas(element, {
                    width: rect.width,
                    height: rect.height,
                    scale: Math.min(devicePixelRatio, 1600 / Math.max(rect.width, rect.height)),
                    style: {
                        width: `${box.width}px`,
                        height: `${box.height}px`,
                        transform: `translate(${box.left - rect.left}px,${box.top - rect.top}px)`,
                        margin: '0',
                    },
                    filter: (node) =>
                        !(
                            node instanceof Element &&
                            node.matches(`${PUI_FEEDBACK_PRIVATE},[data-feedback-ui],script,noscript`)
                        ),
                    fetchFn: async (url) =>
                        new URL(url, location.href).origin === location.origin || url.startsWith('data:')
                            ? false
                            : 'data:,',
                });
                return await feedbackWebp(canvas);
            } catch {
                return null;
            }
        },
    };
}
export function provideFeedbackScreenshot(): Provider {
    return { provide: PUI_FEEDBACK_SCREENSHOT, useFactory: domFeedbackScreenshot };
}

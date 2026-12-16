import { addLogListener } from '@nexplore/practices-ng-logging';
import {
    feedbackSource,
    feedbackText,
    PuiFeedbackBuffer,
    PuiFeedbackContextSource,
} from '@nexplore/practices-ui-tailwind';

export function feedbackLogging(): PuiFeedbackContextSource {
    const buffer = new PuiFeedbackBuffer();
    return {
        ...feedbackSource('logging', () => buffer.read(), true),
        start: () =>
            addLogListener(({ level, topic, context, messages }) => {
                buffer.push([level, topic, context ?? '', ...messages.map(feedbackText)].join(' '));
            }),
    };
}

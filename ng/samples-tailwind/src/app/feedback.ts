import { signal, VERSION } from '@angular/core';
import {
    clipboardMarkdown,
    displayMediaFeedback,
    downloadFeedback,
    feedbackConsole,
    feedbackSource,
    githubIssueUrl,
    provideFeedback,
    provideFeedbackWebMcp,
    PUI_FEEDBACK_FALLBACK,
    PUI_FEEDBACK_VERSION,
    PuiFeedbackSink,
} from '@nexplore/practices-ui-tailwind';
import { feedbackLogging } from '@nexplore/practices-ui-tailwind/feedback-logging';
import { provideFeedbackScreenshot } from '@nexplore/practices-ui-tailwind/feedback-screenshot';

export const webMcpEnabled = signal(false);
export const lastPreview = signal('');
const previewSink: PuiFeedbackSink = {
    id: 'preview',
    labelKey: 'Preview locally',
    async submit(report) {
        lastPreview.set(report.message);
        return { status: 'sent', messageKey: 'Preview ready. Nothing was sent externally.' };
    },
};
export const sampleFeedback = [
    provideFeedback({
        // This public demo lets visitors review a draft before opening the issue tracker.
        enabled: true,
        host: 'custom',
        sinks: [
            githubIssueUrl({ owner: 'nexplore', repo: 'nexplore-practices', labels: ['feedback'] }),
            clipboardMarkdown(),
            downloadFeedback(),
            previewSink,
        ],
        sources: [
            feedbackConsole(),
            feedbackLogging(),
            {
                ...feedbackSource('layout', () => document.documentElement.dataset.experience, true),
                labelKey: 'Demo layout',
            },
        ],
    }),
    provideFeedbackScreenshot(),
    { provide: PUI_FEEDBACK_FALLBACK, useFactory: displayMediaFeedback },
    { provide: PUI_FEEDBACK_VERSION, useValue: `Practices UI · Angular ${VERSION.full}` },
    provideFeedbackWebMcp(webMcpEnabled),
];

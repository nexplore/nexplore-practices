import { PuiFeedbackReport, PuiFeedbackSink } from './contracts';

export function puiFeedbackToMarkdown(report: PuiFeedbackReport): string {
    const { message, attachments, ...details } = report;
    const json = JSON.stringify(details, null, 2).replace(/`/g, '\\u0060');
    return [message, '```json\n' + json + '\n```', ...attachments.map((file) => file.name)].join('\n\n');
}

export interface PuiGithubIssueOptions {
    owner: string;
    repo: string;
    labels?: string[];
    maxUrlLength?: number;
}

export function feedbackIssueUrl(report: PuiFeedbackReport, options: PuiGithubIssueOptions) {
    const budget = Math.min(options.maxUrlLength ?? 7000, 8191);
    const url = new URL(
        `https://github.com/${encodeURIComponent(options.owner)}/${encodeURIComponent(options.repo)}/issues/new`,
    );
    url.searchParams.set('title', Array.from(report.message.split('\n')[0]).slice(0, 72).join(''));
    if (options.labels?.length) url.searchParams.set('labels', options.labels.join(','));
    const context = { ...report.context };
    const order = [...new Set(['console', 'network', ...Object.keys(context)])].filter((key) =>
        Object.prototype.hasOwnProperty.call(context, key),
    );
    let truncated = false;
    for (;;) {
        const body = puiFeedbackToMarkdown({ ...report, context }) + (truncated ? '\n\n[truncated]' : '');
        url.searchParams.set('body', body);
        if (url.href.length <= budget) return { url: url.href, body, truncated };
        const key = order.shift();
        if (!key) {
            url.searchParams.set('title', 'Feedback');
            return url.href.length <= budget ? { url: url.href, body, truncated } : null;
        }
        delete context[key];
        truncated = true;
    }
}

async function prepareIssue(report: PuiFeedbackReport, options: PuiGithubIssueOptions) {
    const issue = feedbackIssueUrl(report, options);
    const image = report.attachments.find((file) => file.mime.startsWith('image/'));
    let png: Blob | null = null;
    if (image && typeof ClipboardItem !== 'undefined') {
        const bitmap = await createImageBitmap(image.blob);
        const canvas = document.createElement('canvas');
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        canvas.getContext('2d')?.drawImage(bitmap, 0, 0);
        bitmap.close();
        png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve));
    }
    return { issue, png, full: puiFeedbackToMarkdown(report) };
}

export function githubIssueUrl(options: PuiGithubIssueOptions): PuiFeedbackSink {
    return {
        id: 'github',
        labelKey: 'Practices.Feedback_github',
        prepare: (report) => prepareIssue(report, options),
        preview(report, prepared) {
            const { issue, full } = prepared as Awaited<ReturnType<typeof prepareIssue>>;
            return issue
                ? `${new URL(issue.url).searchParams.get('title')}\n\n${issue.body}` +
                      (issue.truncated && !report.attachments.length ? `\n\n${full}` : '')
                : full;
        },
        async submit(report, { prepared }) {
            const payload = prepared as Awaited<ReturnType<typeof prepareIssue>>;
            if (!payload?.issue) return { status: 'failed', messageKey: 'Practices.Feedback_tooLong' };
            const { url, truncated } = payload.issue;
            window.open(url, '_blank', 'noopener');
            let messageKey = 'Practices.Feedback_handoff';
            try {
                if (payload.png) {
                    await navigator.clipboard.write([new ClipboardItem({ 'image/png': payload.png })]);
                    messageKey = 'Practices.Feedback_pasteImage';
                } else if (report.attachments.length) messageKey = 'Practices.Feedback_manual';
                else if (truncated) {
                    await navigator.clipboard.writeText(payload.full);
                    messageKey = 'Practices.Feedback_pasteText';
                }
            } catch {
                messageKey = 'Practices.Feedback_manual';
            }
            return { status: 'handoff', url, messageKey };
        },
    };
}
export function clipboardMarkdown(): PuiFeedbackSink {
    return {
        id: 'clipboard',
        labelKey: 'Practices.Feedback_clipboard',
        preview: puiFeedbackToMarkdown,
        async submit(report) {
            await navigator.clipboard.writeText(puiFeedbackToMarkdown(report));
            return { status: 'copied' };
        },
    };
}
export function downloadFeedback(): PuiFeedbackSink {
    return {
        id: 'download',
        labelKey: 'Practices.Feedback_download',
        async submit(report) {
            const attachments: { data: string; name: string; mime: string; kind: string }[] = [];
            for (const { blob, ...metadata } of report.attachments) {
                const data = await new Promise<string>((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(String(reader.result));
                    reader.onerror = reject;
                    reader.readAsDataURL(blob);
                });
                attachments.push({ ...metadata, data });
            }
            const link = document.createElement('a');
            link.href = URL.createObjectURL(
                new Blob([JSON.stringify({ ...report, attachments }, null, 2)], { type: 'application/json' }),
            );
            link.download = `feedback-${report.id}.json`;
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 1000);
            return { status: 'handoff', messageKey: 'Practices.Feedback_downloaded' };
        },
    };
}
export function mailtoFeedback(address: string): PuiFeedbackSink {
    return {
        id: 'mailto',
        labelKey: 'Practices.Feedback_mailto',
        async submit(report) {
            const url = `mailto:${encodeURIComponent(address)}?body=${encodeURIComponent(puiFeedbackToMarkdown(report))}`;
            if (url.length > 2000 || report.attachments.length)
                return { status: 'failed', messageKey: 'Practices.Feedback_tooLong' };
            window.location.assign(url);
            return { status: 'handoff' };
        },
    };
}

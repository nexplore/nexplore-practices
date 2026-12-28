import { InjectionToken } from '@angular/core';

export type PuiFeedbackPhase = 'idle' | 'picking' | 'composing' | 'reviewing' | 'submitting' | 'done' | 'failed';
export type PuiFeedbackRedactor = (text: string) => string;
export interface PuiFeedbackAttachment {
    blob: Blob;
    mime: string;
    name: string;
    kind: string;
}
export interface PuiFeedbackDraft {
    message: string;
    fields: Record<string, unknown>;
}
export interface PuiFeedbackReport extends PuiFeedbackDraft {
    id: string;
    createdAt: string;
    origin: 'user' | 'agent';
    context: Record<string, unknown>;
    attachments: PuiFeedbackAttachment[];
}
export interface PuiFeedbackResult {
    status: 'sent' | 'handoff' | 'copied' | 'failed';
    url?: string;
    messageKey?: string;
}
export interface PuiFeedbackSubmission {
    signal: AbortSignal;
    prepared?: unknown;
}
export interface PuiFeedbackSink {
    id: string;
    labelKey: string;
    prepare?(report: PuiFeedbackReport): Promise<unknown>;
    preview?(report: PuiFeedbackReport, prepared: unknown): string;
    submit(report: PuiFeedbackReport, context: PuiFeedbackSubmission): Promise<PuiFeedbackResult>;
}
export interface PuiFeedbackContextSource {
    id: string;
    labelKey: string;
    defaultConsent: boolean;
    sensitive: boolean;
    collect(): unknown | Promise<unknown>;
    preview(): string;
    start?(): () => void;
}
export interface PuiFeedbackScreenshotProvider {
    readonly previewOnPick?: boolean;
    capture(target?: Element | DOMRect): Promise<Blob | null>;
    close?(): void;
}
export const PUI_FEEDBACK_SINKS = new InjectionToken<readonly PuiFeedbackSink[]>('Feedback sinks');
export const PUI_FEEDBACK_SOURCES = new InjectionToken<readonly PuiFeedbackContextSource[]>('Feedback sources');
export const PUI_FEEDBACK_REDACTORS = new InjectionToken<readonly PuiFeedbackRedactor[]>('Feedback redactors');
export const PUI_FEEDBACK_VERSION = new InjectionToken<string>('Feedback version');
export const PUI_FEEDBACK_SCREENSHOT = new InjectionToken<PuiFeedbackScreenshotProvider>('Feedback screenshot');
export const PUI_FEEDBACK_FALLBACK = new InjectionToken<PuiFeedbackScreenshotProvider>('Feedback fallback');
export const PUI_FEEDBACK_PRIVATE =
    'input,textarea,select,option,[contenteditable],[autocomplete^="cc-" i],[puiFeedbackRedact],[data-pui-feedback-redact],iframe,canvas,video';

export function feedbackRedactors(email = true): PuiFeedbackRedactor[] {
    return [
        (text) => text.replace(/\bBearer\s+[^\s,;"']+/gi, 'Bearer [redacted]'),
        (text) => text.replace(/\beyJ[\w-]+\.[\w-]+\.[\w-]+/g, '[redacted]'),
        (text) => text.replace(/([?&][^\s=&?#]+)=([^&#\s"']*)/g, '$1=[redacted]'),
        (text) => (email ? text.replace(/[^\s@<>"']+@[^\s@<>"']+\.[\w-]+/g, '[redacted]') : text),
    ];
}

export function feedbackText(value: unknown): string {
    if (value instanceof Error) return value.message;
    if (value === null || typeof value !== 'object') return String(value);
    return Array.isArray(value) ? '[array]' : '[object]';
}

export class PuiFeedbackBuffer {
    private readonly entries: { text: string; bytes: number }[] = [];
    private bytes = 0;
    push(text: string) {
        const bytes = new TextEncoder().encode(text).length;
        if (bytes > 20000) return;
        this.entries.push({ text, bytes });
        this.bytes += bytes;
        while (this.entries.length > 200 || this.bytes > 20000) this.bytes -= this.entries.shift()?.bytes ?? 0;
    }
    read() {
        return this.entries.map((entry) => entry.text);
    }
}

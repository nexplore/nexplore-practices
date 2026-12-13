import { InjectionToken } from '@angular/core';
import { feedbackText, PUI_FEEDBACK_PRIVATE, PuiFeedbackBuffer, PuiFeedbackContextSource } from './contracts';

export function feedbackSource(id: string, collect: () => unknown, sensitive = false): PuiFeedbackContextSource {
    return {
        id,
        labelKey: `Practices.Feedback_${id}`,
        defaultConsent: !sensitive,
        sensitive,
        collect,
        preview: () => JSON.stringify(collect()),
    };
}

export function feedbackRoute(allow: string[] = []) {
    return feedbackSource('route', () => {
        const url = new URL(location.href);
        url.hash = '';
        url.username = url.password = '';
        for (const name of Array.from(url.searchParams.keys()))
            if (!allow.includes(name)) url.searchParams.delete(name);
        return url.href;
    });
}
export function feedbackViewport() {
    return feedbackSource('viewport', () => ({
        width: innerWidth,
        height: innerHeight,
        ratio: devicePixelRatio,
        pointer: matchMedia('(pointer: coarse)').matches
            ? 'coarse'
            : matchMedia('(pointer: fine)').matches
              ? 'fine'
              : 'none',
        scheme: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
        language: navigator.language,
    }));
}
export function feedbackVersion(version: string) {
    return feedbackSource('version', () => version);
}
export function feedbackElement(read: () => unknown) {
    return feedbackSource('element', read, true);
}

function safeText(element: Element | null): string {
    if (!element || element.closest(PUI_FEEDBACK_PRIVATE)) return '';
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    let text = '';
    while (walker.nextNode() && text.length < 80) {
        if (
            !walker.currentNode.parentElement?.closest(
                `${PUI_FEEDBACK_PRIVATE},script,style,[hidden],[aria-hidden="true"]`,
            )
        ) {
            text += walker.currentNode.textContent ?? '';
        }
    }
    return text.trim().slice(0, 80);
}
export function describeFeedbackElement(element: Element, point?: { clientX: number; clientY: number }) {
    const rect = element.getBoundingClientRect();
    const path: string[] = [];
    for (let node: Element | null = element; node; node = node.parentElement) {
        const siblings = Array.from(node.parentElement?.children ?? []).filter(
            (child) => child.localName === node?.localName,
        );
        path.unshift(`${node.localName}[${siblings.indexOf(node) + 1 || 1}]`);
    }
    const text = safeText(element);
    const name = element.closest(PUI_FEEDBACK_PRIVATE)
        ? ''
        : element.getAttribute('aria-label') ||
          element
              .getAttribute('aria-labelledby')
              ?.split(/\s+/)
              .map((id) => safeText(document.getElementById(id)))
              .join(' ') ||
          element.getAttribute('alt') ||
          text;
    return {
        tag: element.localName,
        role:
            element.getAttribute('role') ||
            ({ button: 'button', a: 'link', input: 'textbox' } as Record<string, string>)[element.localName],
        name: name.slice(0, 80),
        text,
        path: path.join('/'),
        rect: { x: rect.left, y: rect.top, width: rect.width, height: rect.height },
        point: point && { x: point.clientX - rect.left, y: point.clientY - rect.top },
    };
}

export function feedbackConsole(): PuiFeedbackContextSource {
    const buffer = new PuiFeedbackBuffer();
    return {
        ...feedbackSource('console', () => buffer.read(), true),
        start() {
            const restore = (['log', 'debug', 'info', 'warn', 'error'] as const).map((level) => {
                const original = console[level];
                const wrapped = (...args: unknown[]) => {
                    original.apply(console, args);
                    buffer.push(`${level}: ${args.map(feedbackText).join(' ')}`);
                };
                console[level] = wrapped;
                return () => {
                    if (console[level] === wrapped) console[level] = original;
                };
            });
            const error = (event: ErrorEvent) => buffer.push(event.message);
            const rejection = (event: PromiseRejectionEvent) => buffer.push(feedbackText(event.reason));
            window.addEventListener('error', error);
            window.addEventListener('unhandledrejection', rejection);
            return () => {
                restore.forEach((reset) => reset());
                window.removeEventListener('error', error);
                window.removeEventListener('unhandledrejection', rejection);
            };
        },
    };
}
export const PUI_FEEDBACK_HTTP = new InjectionToken<PuiFeedbackBuffer>('Feedback HTTP');
export function feedbackNetwork(buffer: PuiFeedbackBuffer) {
    return feedbackSource('network', () => buffer.read(), true);
}

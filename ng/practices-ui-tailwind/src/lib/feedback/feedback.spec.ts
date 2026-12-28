import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, expect, it, jest } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { TextEncoder } from 'node:util';
import { PuiAdaptiveLayout } from '../adaptive-layout/adaptive-layout';
import {
    feedbackRedactors,
    PUI_FEEDBACK_SCREENSHOT,
    PuiFeedbackBuffer,
    PuiFeedbackReport,
    PuiFeedbackSink,
} from './contracts';
import { PuiFeedbackController } from './controller';
import { PuiFeedbackTriggerDirective } from './directives';
import { PuiFeedbackComponent } from './flow';
import { feedbackAtPoint, PuiFeedbackPickerComponent } from './picker';
import { provideFeedback } from './providers';
import { clipboardMarkdown, feedbackIssueUrl, githubIssueUrl, mailtoFeedback } from './sinks';
import { describeFeedbackElement, feedbackConsole, feedbackSource } from './sources';
import { provideFeedbackWebMcp, registerFeedbackTools } from './webmcp';

setupZonelessTestEnv();
Object.assign(globalThis, { TextEncoder });
afterEach(() => {
    TestBed.resetTestingModule();
    jest.restoreAllMocks();
});

const report: PuiFeedbackReport = {
    id: '123',
    createdAt: '2026-12-13',
    origin: 'user',
    message: 'Zürich 🙂 & 100%',
    fields: {},
    context: {},
    attachments: [],
};
const options = { owner: 'nexplore', repo: 'nexplore-practices', labels: ['feedback'] };
const sink: PuiFeedbackSink = {
    id: 'test',
    labelKey: 'test',
    async submit() {
        return { status: 'sent' };
    },
};
it('attaches a single floating host after rendering and removes it with the application', () => {
    TestBed.configureTestingModule({ providers: [provideFeedback({ enabled: true, sinks: [sink] })] });
    TestBed.inject(PuiFeedbackController);
    const hosts = () => document.querySelectorAll('body > pui-feedback');
    expect(hosts()).toHaveLength(0);
    TestBed.tick();
    TestBed.tick();
    expect(hosts()).toHaveLength(1);
    expect(hosts()[0].querySelector('button')).not.toBeNull();
    TestBed.resetTestingModule();
    expect(hosts()).toHaveLength(0);
});

it('leaves host rendering to the application in custom mode', () => {
    setup();
    TestBed.tick();
    expect(document.querySelector('body > pui-feedback')).toBeNull();
});

function setup() {
    const collect = jest.fn(() => 'Bearer private');
    const submit = jest.spyOn(sink, 'submit');
    TestBed.configureTestingModule({
        providers: [
            provideFeedback({
                enabled: true,
                host: 'custom',
                sinks: [sink],
                sources: [feedbackSource('private', collect, true), feedbackSource('viewport', () => 'small')],
            }),
        ],
    });
    return { controller: TestBed.inject(PuiFeedbackController), collect, submit };
}
it('anchors a non-modal popover and protects a draft from outside clicks', async () => {
    const { controller } = setup();
    jest.spyOn(TestBed.inject(PuiAdaptiveLayout), 'wide').mockReturnValue(true);
    const fixture = TestBed.createComponent(PuiFeedbackComponent);
    fixture.detectChanges();
    const trigger = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    trigger.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(controller.anchor).toBe(trigger);
    const panel = document.querySelector('.pui-feedback-popover');
    expect(panel?.getAttribute('role')).toBe('dialog');
    expect(panel?.getAttribute('aria-modal')).toBeNull();
    expect(panel?.querySelector('textarea')).toBeTruthy();
    controller.draft.set({ message: 'Keep this', fields: {} });
    document.body.click();
    expect(controller.draft().message).toBe('Keep this');
    controller.draft.set({ message: '', fields: {} });
    document.body.click();
    expect(controller.phase()).toBe('idle');
});

it('previews the picked area locally without granting consent and clears it on removal', async () => {
    const image = new Blob(['preview']);
    const capture = jest.fn<(target?: Element | DOMRect) => Promise<Blob>>().mockResolvedValue(image);
    TestBed.configureTestingModule({
        providers: [
            provideFeedback({ enabled: true, host: 'custom', sinks: [sink] }),
            { provide: PUI_FEEDBACK_SCREENSHOT, useValue: { previewOnPick: true, capture } },
        ],
    });
    const controller = TestBed.inject(PuiFeedbackController);
    controller.open();
    controller.pick();
    const area = new DOMRect(10, 20, 120, 60);
    controller.choose(area);
    await Promise.resolve();
    expect(capture).toHaveBeenCalledWith(area);
    expect(controller.screenshot()).toBe(image);
    expect(controller.screenshotConsent()).toBe(false);
    expect(controller.consent().element).toBe(false);
    controller.clearSelection();
    expect(controller.screenshot()).toBeNull();
    expect(controller.target()).toBeUndefined();
    expect(controller.selected()).toBeNull();
});
it('only collects chosen data, freezes the review and prevents duplicate submission', async () => {
    const { controller, collect, submit } = setup();
    controller.open();
    controller.draft.set({ message: 'Please review person@example.com', fields: { note: 'Bearer abc' } });
    await controller.submit();
    expect(submit).not.toHaveBeenCalled();
    await controller.review();
    expect(controller.phase()).toBe('reviewing');
    expect(collect).not.toHaveBeenCalled();
    expect(controller.preview()).not.toMatch(/example.com|abc/);
    controller.draft.set({ message: 'changed', fields: {} });
    await controller.submit();
    await controller.submit();
    expect(submit).toHaveBeenCalledTimes(1);
    expect(submit.mock.calls[0][0].message).toBe('Please review [redacted]');
    expect(controller.phase()).toBe('done');
    controller.close();
    expect(controller.report()).toBeNull();
});
it('discards work completed after close', async () => {
    const { controller } = setup();
    controller.open();
    controller.draft.set(report);
    const pending = controller.review();
    controller.close();
    await pending;
    expect(controller.phase()).toBe('idle');
    expect(controller.report()).toBeNull();
});
it('redacts credentials and query values, with optional email handling', () => {
    const text = 'Bearer secret eyJhello.payload.sig ?name=sensitive&next=123 person@example.com';
    const apply = (email: boolean) => feedbackRedactors(email).reduce((value, redact) => redact(value), text);
    expect(apply(true)).not.toMatch(/secret|eyJ|sensitive|123|@/);
    expect(apply(false)).toContain('person@example.com');
});
it('budgets the fully encoded URL and removes console, then network, before other context', () => {
    const context = { route: 'home', console: 'x'.repeat(4000), network: 'y'.repeat(1200) };
    const issue = feedbackIssueUrl({ ...report, context }, { ...options, maxUrlLength: 2000 });
    expect(issue?.url.length).toBeLessThanOrEqual(2000);
    const body = new URL(issue?.url ?? '').searchParams.get('body');
    expect(body).toContain(report.message);
    expect(body).toContain('[truncated]');
    expect(body).toContain('network');
    expect(body).not.toContain('console');
    const shorter = feedbackIssueUrl({ ...report, context }, { ...options, maxUrlLength: 600 });
    expect(shorter?.body).toContain('home');
    expect(shorter?.body).not.toContain('network');
    expect(feedbackIssueUrl({ ...report, message: '🍇'.repeat(900) }, { ...options, maxUrlLength: 9900 })).toBeNull();
});
it('hands off synchronously without posting and rejects oversize email', async () => {
    const open = jest.spyOn(window, 'open').mockReturnValue(null);
    const github = githubIssueUrl(options);
    const signal = new AbortController().signal;
    const pending = github.submit(report, { signal, prepared: await github.prepare?.(report) });
    expect(open).toHaveBeenCalledWith(expect.stringContaining('labels=feedback'), '_blank', 'noopener');
    expect((await pending).status).toBe('handoff');
    expect(
        (await mailtoFeedback('test@example.org').submit({ ...report, message: 'a'.repeat(2001) }, { signal })).status
    ).toBe('failed');
    const writeText = jest.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    expect((await clipboardMarkdown().submit(report, { signal })).status).toBe('copied');
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining(report.message));
});
it('limits bytes and entries, and restores console methods', () => {
    const buffer = new PuiFeedbackBuffer();
    for (let index = 0; index < 230; index++) buffer.push(String(index));
    expect(buffer.read()).toHaveLength(200);
    buffer.push('🙂'.repeat(5000));
    expect(buffer.read()).toHaveLength(1);
    const original = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const source = feedbackConsole();
    const stop = source.start?.();
    console.warn('testing');
    stop?.();
    expect(source.collect()).toEqual(['warn: testing']);
    expect(console.warn).toBe(original);
});
it('does not read input values or opted-out descendants', () => {
    const area = document.createElement('section');
    area.innerHTML =
        '<span>public</span><input value="secret"><textarea>private</textarea><span puiFeedbackRedact>hidden</span>';
    expect(describeFeedbackElement(area).text).toBe('public');
    expect(JSON.stringify(describeFeedbackElement(area.children[1]))).not.toContain('secret');
});
it('skips its own UI and supports keyboard picking without taking focus', async () => {
    const { controller } = setup();
    controller.open();
    controller.pick();
    const fixture = TestBed.createComponent(PuiFeedbackPickerComponent);
    await fixture.whenStable();
    const parent = document.createElement('section');
    const child = document.createElement('button');
    parent.append(child);
    document.body.prepend(parent);
    jest.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
        width: 30,
        height: 20,
        top: 0,
        left: 0,
    } as DOMRect);
    Object.defineProperty(document, 'elementsFromPoint', {
        configurable: true,
        value: () => [fixture.nativeElement, child],
    });
    expect(feedbackAtPoint(1, 1)).toBe(child);
    const before = document.activeElement;
    for (const key of ['ArrowDown', 'ArrowDown', 'Enter'])
        document.dispatchEvent(new KeyboardEvent('keydown', { key }));
    expect(controller.target()).toBe(child);
    expect(document.activeElement).toBe(before);
    parent.remove();
});
it('registers abortable tools, drafts without submitting and waits for human confirmation', async () => {
    const { controller, submit } = setup();
    type Tool = Parameters<Parameters<typeof registerFeedbackTools>[0]['registerTool']>[0];
    const tools = new Map<string, Tool>();
    const stop = registerFeedbackTools(
        {
            registerTool(tool, { signal }) {
                tools.set(tool.name, tool);
                signal.addEventListener('abort', () => tools.delete(tool.name));
            },
        },
        controller,
        (key) => key
    );
    expect(tools.size).toBe(3);
    const draft = tools.get('feedback_draft');
    expect(await draft?.execute({ message: false })).toBe('cancelled');
    expect(await draft?.execute({ message: 'Test', fields: [] })).toBe('cancelled');
    expect(await draft?.execute({ message: 'Test' }, { signal: AbortSignal.abort() })).toBe('cancelled');
    expect(controller.phase()).toBe('idle');
    await tools.get('feedback_draft')?.execute({ message: 'Test' });
    expect(controller.origin()).toBe('agent');
    const result = tools.get('feedback_submit')?.execute({});
    await controller.review();
    expect(submit).not.toHaveBeenCalled();
    await controller.submit();
    expect(await result).toBe('sent');
    controller.close();
    await tools.get('feedback_draft')?.execute({ message: 'Cancel' });
    const cancelled = tools.get('feedback_submit')?.execute({});
    stop();
    expect(await cancelled).toBe('cancelled');
    expect(tools.size).toBe(0);
});
it('does not start listeners or mount a flow when disabled', async () => {
    @Component({
        imports: [PuiFeedbackComponent, PuiFeedbackTriggerDirective],
        changeDetection: ChangeDetectionStrategy.OnPush,
        template: `<button puiFeedbackTrigger>Feedback</button><pui-feedback />`,
    })
    class Host {}
    const source = feedbackConsole();
    const start = jest.spyOn(source, 'start');
    TestBed.configureTestingModule({
        providers: [provideFeedback({ enabled: false, sources: [source] }), provideFeedbackWebMcp()],
    });
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    expect(start).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('button').hidden).toBe(true);
    expect(fixture.nativeElement.querySelector('dialog')).toBeNull();
});

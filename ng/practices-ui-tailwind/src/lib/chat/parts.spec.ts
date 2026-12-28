import { TestBed } from '@angular/core/testing';
import { expect, it, jest } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';

import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { PuiChatController } from './controller';
import {
    PUI_CHAT_TOOL_SUMMARY,
    PUI_CHAT_TOOL_VIEW,
    PuiChatApprovalComponent,
    PuiChatMessageComponent,
    PuiChatPartDirective,
    PuiChatStatusComponent,
    PuiChatSuggestionsComponent,
    PuiChatToolCallComponent,
    puiChatLink,
} from './parts';
import { PuiChatPromptInputComponent } from './prompt';
import { PuiChatViewportComponent, PuiChatViewportDirective } from './viewport';
import { PuiBatchReviewComponent, PuiBatchReview } from '../change-review/batch-review';
import { PuiScriptedChatModel } from '@nexplore/practices-ui-tailwind/chat-testing';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

const createChat = () =>
    new PuiChatController({ model: new PuiScriptedChatModel(() => [{ type: 'text', text: 'Hello' }]) });

it('shows text as text, keeps reasoning collapsed, and limits links and file rendering', async () => {
    const fixture = TestBed.createComponent(PuiChatMessageComponent);
    fixture.componentRef.setInput('message', {
        id: '1',
        role: 'assistant',
        parts: [
            { type: 'text', text: '<script>1</script>' },
            { type: 'reasoning', text: 'Reason' },
            { type: 'source', title: 'Safe', url: 'https://example.org/path' },
            { type: 'source', title: 'Unsafe', url: 'javascript:x' },
            { type: 'file', name: 'Image', url: 'data:image/png,abc', mediaType: 'image/png' },
            { type: 'data', name: 'Log', data: { note: '<img src=x>' } },
        ],
    });
    fixture.componentRef.setInput('chat', createChat());
    await fixture.whenStable();
    const el = fixture.nativeElement;
    expect(el.textContent).toContain('<script>1</script>');
    expect(el.querySelector('script,img')).toBeNull();
    expect(el.querySelector('pui-chat-reasoning details').open).toBe(false);
    expect(el.querySelectorAll('a')).toHaveLength(1);
    expect(el.querySelector('a').rel).toBe('noopener noreferrer');
    expect(puiChatLink('https://user:pw@example.org')).toBeUndefined();
    expect(puiChatLink('//example.org')).toBeUndefined();
});

it('is replaceable per part and keeps the message author accessible', async () => {
    @Component({
        selector: 'test-parts',
        imports: [PuiChatPartDirective, PuiChatMessageComponent],
        changeDetection: ChangeDetectionStrategy.OnPush,
        template: `<pui-chat-message [chat]="chat" [message]="message">
            <ng-template puiChatPart="text" let-part
                ><strong>{{ part.text }}</strong></ng-template
            >
        </pui-chat-message>`,
    })
    class Host {
        readonly chat = createChat();
        readonly message = { id: 'm', role: 'assistant', parts: [{ type: 'text', text: 'Answer' }] } as const;
    }
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('strong').textContent).toBe('Answer');
    expect(fixture.nativeElement.querySelector('pui-chat-message').getAttribute('aria-label')).toBe('Assistant');
});

it('sends a Signal Form with Enter, preserves a newline and ignores input method composition', async () => {
    const fixture = TestBed.createComponent(PuiChatPromptInputComponent);
    const chat = createChat();
    fixture.componentRef.setInput('chat', chat);
    await fixture.whenStable();
    const box: HTMLTextAreaElement = fixture.nativeElement.querySelector('textarea');
    const key = (init: KeyboardEventInit) =>
        box.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'Enter', ...init }));
    expect(fixture.nativeElement.querySelector('button').disabled).toBe(true);
    box.value = ' Hello ';
    box.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.draft()).toBe(' Hello ');
    expect(key({ isComposing: true })).toBe(true);
    expect(key({ shiftKey: true })).toBe(true);
    expect(chat.messages()).toEqual([]);
    expect(key({})).toBe(false);
    await fixture.whenStable();
    expect(box.value).toBe('');
    expect(chat.messages()[0].parts[0]).toEqual({ type: 'text', text: 'Hello' });
});

it('announces status without enabling live token announcements and stops following while scrolled up', async () => {
    const saved = globalThis.ResizeObserver;
    let resize!: () => void;
    const disconnect = jest.fn();
    Object.assign(globalThis, {
        ResizeObserver: class {
            constructor(callback: () => void) {
                resize = callback;
            }
            observe = jest.fn();
            disconnect = disconnect;
        },
    });
    try {
        const fixture = TestBed.createComponent(PuiChatViewportComponent);
        await fixture.whenStable();
        const log: HTMLElement = fixture.nativeElement.querySelector('[role=log]');
        const viewport = fixture.debugElement
            .query(By.directive(PuiChatViewportDirective))
            .injector.get(PuiChatViewportDirective);
        expect(log.getAttribute('aria-live')).toBe('off');
        let contentHeight = 360;
        Object.defineProperties(log, { scrollHeight: { get: () => contentHeight }, clientHeight: { value: 100 } });
        resize();
        expect(log.scrollTop).toBe(360);
        // An embedded view grew after our scroll write but before its scroll event.
        contentHeight = 620;
        log.dispatchEvent(new Event('scroll'));
        resize();
        expect(log.scrollTop).toBe(620);
        log.scrollTop = 15;
        log.dispatchEvent(new Event('scroll'));
        resize();
        expect(log.scrollTop).toBe(15);
        expect(viewport.atBottom()).toBe(false);
        await fixture.whenStable();
        fixture.nativeElement.querySelector('button').click();
        expect(log.scrollTop).toBe(620);
        expect(document.activeElement).toBe(log);
        const details = document.createElement('details');
        log.append(details);
        contentHeight = 900;
        details.open = true;
        await fixture.whenStable();
        resize();
        expect(log.scrollTop).toBe(620);
        expect(viewport.atBottom()).toBe(false);
        fixture.componentInstance.toBottom();
        expect(log.scrollTop).toBe(900);
        fixture.destroy();
        expect(disconnect).toHaveBeenCalled();
    } finally {
        Object.assign(globalThis, { ResizeObserver: saved });
    }
    const chat = new PuiChatController({
        model: new PuiScriptedChatModel(() => {
            throw new Error('private details');
        }),
    });
    const fixture = TestBed.createComponent(PuiChatStatusComponent);
    fixture.componentRef.setInput('chat', chat);
    await chat.send('hello');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role=status]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[role=alert]').textContent).not.toContain('private details');
});

it('presents native batch controls and ties a decision to the request ID', async () => {
    const batch = new PuiBatchReview(
        {
            version: 1,
            summary: 'Edit',
            rows: [{ name: 'Book', id: 'book', kind: 'update', changes: [{ kind: 'value', from: 'A', to: 'B' }] }],
        },
        async () => [{ id: 'book', status: 'applied' }]
    );
    const fixture = TestBed.createComponent(PuiChatApprovalComponent);
    fixture.componentRef.setInput('request', {
        id: 'review',
        title: 'Edit',
        name: 'save',
        origin: 'agent-chat',
        batch,
    });
    const onDecision = jest.fn();
    fixture.componentInstance.decision.subscribe(onDecision);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role=alert]').textContent).toContain('Edit');
    const part = fixture.debugElement
        .query(By.directive(PuiBatchReviewComponent))
        .injector.get(PuiBatchReviewComponent);
    expect(part.review()).toBe(batch);
    await batch.approve();
    await fixture.whenStable();
    fixture.nativeElement.querySelector('footer button').click();
    expect(onDecision).toHaveBeenCalledWith({ id: 'review', approved: true });
});

it('offers suggestions as buttons and reports tool errors with an alert', async () => {
    const fixture = TestBed.createComponent(PuiChatSuggestionsComponent);
    const choose = jest.fn();
    fixture.componentRef.setInput('suggestions', ['List products']);
    fixture.componentInstance.choose.subscribe(choose);
    await fixture.whenStable();
    fixture.nativeElement.querySelector('button').click();
    expect(choose).toHaveBeenCalledWith('List products');
    const tool = TestBed.createComponent(PuiChatToolCallComponent);
    tool.componentRef.setInput('part', {
        type: 'tool-call',
        name: 'read',
        callId: '1',
        input: {},
        state: 'error',
        result: { data: 'No products' },
    });
    tool.componentRef.setInput('chat', createChat());
    await tool.whenStable();
    expect(tool.nativeElement.querySelector('[role=alert]').textContent).toContain('No products');
});

it('returns focus to the message field after button submission and keeps its accessible name with custom help', async () => {
    const fixture = TestBed.createComponent(PuiChatPromptInputComponent);
    const chat = createChat();
    fixture.componentRef.setInput('chat', chat);
    fixture.componentRef.setInput('placeholder', 'Find a product');
    fixture.componentRef.setInput('draft', 'List inventory');
    await fixture.whenStable();
    const box: HTMLTextAreaElement = fixture.nativeElement.querySelector('textarea');
    const send: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(box.placeholder).toBe('Find a product');
    expect(box.getAttribute('aria-label')).toBe('Message');
    expect(send.getAttribute('aria-label')).toBe('Send');
    send.focus();
    send.click();
    await fixture.whenStable();
    expect(chat.messages()[0].parts[0]).toEqual({ type: 'text', text: 'List inventory' });
    expect(document.activeElement).toBe(box);
});

it('keeps the prompt separate from the suggestion label and description', async () => {
    const fixture = TestBed.createComponent(PuiChatSuggestionsComponent);
    fixture.componentRef.setInput('suggestions', [
        { label: 'Browse', description: 'Find stock', icon: 'search', prompt: 'List inventory' },
        'Try again',
    ]);
    const choose = jest.fn();
    fixture.componentInstance.choose.subscribe(choose);
    await fixture.whenStable();
    const buttons = fixture.nativeElement.querySelectorAll('button');
    expect(buttons[0].getAttribute('aria-label')).toBe('Browse');
    expect(buttons[0].getAttribute('aria-description')).toBe('Find stock');
    expect(buttons[0].type).toBe('button');
    buttons[0].click();
    buttons[1].click();
    expect(choose.mock.calls).toEqual([['List inventory'], ['Try again']]);
});

it('offers trusted host copy while retaining the exact tool identity, arguments and human decision', async () => {
    const describe = (name: string) =>
        name === 'publish'
            ? { title: 'Publish Ink', description: 'Only this draft changes.', approveLabel: 'Publish draft' }
            : undefined;
    TestBed.configureTestingModule({ providers: [{ provide: PUI_CHAT_TOOL_SUMMARY, useValue: describe }] });
    const fixture = TestBed.createComponent(PuiChatApprovalComponent);
    const input = { ids: ['ink'], query: '<script>1</script>' };
    const request = { id: 'r', name: 'publish', callId: 'c', title: 'Unknown', input, origin: 'agent-mcp' };
    const decide = jest.fn();
    fixture.componentInstance.decision.subscribe(decide);
    fixture.componentRef.setInput('request', request);
    await fixture.whenStable();
    const el = fixture.nativeElement;
    expect(el.querySelector('[role=alert]').textContent).toContain('Publish Ink');
    expect(el.querySelector('footer button:last-child').textContent.trim()).toBe('Publish draft');
    expect(el.querySelector('summary').textContent).toContain('Request details');
    expect(el.querySelector('details').hasAttribute('data-described')).toBe(true);
    expect(el.querySelector('summary code').textContent).toBe('publish');
    expect(el.querySelector('details').open).toBe(false);
    el.querySelector('summary').click();
    expect(el.querySelector('pre').textContent).toBe(JSON.stringify(input, null, 2));
    expect(el.querySelector('script')).toBeNull();
    expect(decide).not.toHaveBeenCalled();
    el.querySelector('footer button').click();
    expect(decide).toHaveBeenCalledWith({ id: 'r', approved: false });
    el.querySelector('summary').click();
    fixture.componentRef.setInput('request', { ...request, id: 'other', name: 'other_tool' });
    await fixture.whenStable();
    expect(el.querySelector('details').open).toBe(true);
    expect(el.querySelector('summary code').textContent).toBe('other_tool');
    expect(el.querySelector('details').hasAttribute('data-described')).toBe(false);
    expect(el.querySelector('footer button:last-child').textContent.trim()).toBe('Allow once');
});

it('distinguishes an interactive result from a finished action', async () => {
    const fixture = TestBed.createComponent(PuiChatToolCallComponent);
    fixture.componentRef.setInput('chat', createChat());
    fixture.componentRef.setInput('part', {
        type: 'tool-call',
        name: 'propose',
        callId: 'p',
        input: {},
        state: 'complete',
        result: { view: {}, data: 'Proposal' },
    });
    await fixture.whenStable();
    const summary = fixture.nativeElement.querySelector('summary');
    expect(summary.textContent).toContain('Interactive');
    expect(summary.textContent).not.toContain('Completed');
});

it('labels the stop action and preserves a draft typed during the previous reply', async () => {
    const model = new PuiScriptedChatModel(async function* ({ signal }) {
        yield { type: 'text', text: 'Starting' };
        if (!signal.aborted)
            await new Promise<void>((resolve) => signal.addEventListener('abort', () => resolve(), { once: true }));
    });
    const chat = new PuiChatController({ model });
    const fixture = TestBed.createComponent(PuiChatPromptInputComponent);
    fixture.componentRef.setInput('chat', chat);
    const sending = chat.send('First question');
    await fixture.whenStable();
    const host = fixture.nativeElement;
    const box = host.querySelector('textarea');
    box.value = 'Follow-up';
    box.dispatchEvent(new Event('input', { bubbles: true }));
    const stop = host.querySelector('.pui-chat-stop');
    expect(stop.textContent.trim()).toBe('Stop');
    stop.focus();
    stop.click();
    await sending;
    await fixture.whenStable();
    expect(chat.status()).toBe('stopped');
    expect(model.requests[0].signal.aborted).toBe(true);
    expect(box.value).toBe('Follow-up');
    expect(document.activeElement).toBe(box);
    expect(host.querySelector('[type=submit]').disabled).toBe(false);
});

it('offers an independent expand button only when the projected view can open it', async () => {
    const view = { canExpand: signal(false), expand: jest.fn() };
    @Component({
        selector: 'test-tool-view',
        changeDetection: ChangeDetectionStrategy.OnPush,
        providers: [{ provide: PUI_CHAT_TOOL_VIEW, useValue: view }],
        template: 'Draft inventory',
    })
    class View {}
    @Component({
        imports: [View, PuiChatToolCallComponent],
        changeDetection: ChangeDetectionStrategy.OnPush,
        template: `<pui-chat-tool-call [part]="part" [chat]="chat"><test-tool-view /></pui-chat-tool-call>`,
    })
    class Host {
        readonly chat = createChat();
        readonly part = {
            type: 'tool-call',
            callId: 'products',
            name: 'list',
            input: {},
            state: 'complete',
            result: { data: 'products', view: {} },
        } as const;
    }
    const fixture = TestBed.createComponent(Host);
    const el = fixture.nativeElement;
    await fixture.whenStable();
    expect(el.querySelector('button')).toBeNull();
    view.canExpand.set(true);
    await fixture.whenStable();
    const expand = el.querySelector('button[aria-haspopup=dialog]');
    expect(expand.getAttribute('aria-label')).toBe('Expand tool view');
    expand.click();
    expect(view.expand).toHaveBeenCalledTimes(1);
    expect(el.querySelector('details').open).toBe(false);
    el.querySelector('summary').click();
    expect(el.querySelector('details').open).toBe(true);
    expect(view.expand).toHaveBeenCalledTimes(1);
});

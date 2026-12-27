import { TestBed } from '@angular/core/testing';
import { expect, it, jest } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';

import { ChangeDetectionStrategy, Component } from '@angular/core';
import { By } from '@angular/platform-browser';
import { PuiChatController } from './controller';
import {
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
        Object.defineProperties(log, { scrollHeight: { value: 360 }, clientHeight: { value: 100 } });
        resize();
        expect(log.scrollTop).toBe(360);
        log.scrollTop = 15;
        log.dispatchEvent(new Event('scroll'));
        resize();
        expect(log.scrollTop).toBe(15);
        expect(viewport.atBottom()).toBe(false);
        await fixture.whenStable();
        fixture.nativeElement.querySelector('button').click();
        expect(log.scrollTop).toBe(360);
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

import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { expect, it, jest } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { PuiScriptedChatModel } from '@nexplore/practices-ui-tailwind/chat-testing';
import type { PuiChatMessage } from './contracts';
import { PuiChatController } from './controller';
import { PuiChatCopyDirective, PuiChatMessageActionsComponent } from './message-actions';
import { PuiChatMessageComponent } from './parts';
import { PuiChatPromptInputComponent } from './prompt';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiChatMessageComponent, PuiChatMessageActionsComponent, PuiChatPromptInputComponent],
    template: `
        @for (message of chat.messages(); track message.id) {
            <pui-chat-message [message]="message" [chat]="chat">
                <pui-chat-message-actions slot="footer" [chat]="chat" [message]="message" />
            </pui-chat-message>
        }
        <pui-chat-prompt-input [(draft)]="draft" [chat]="chat" />
    `,
})
class Host {
    readonly model = new PuiScriptedChatModel((_, index) => [{ type: 'text', text: 'Answer ' + index }]);
    readonly chat = new PuiChatController({ model: this.model });
    readonly draft = signal('My next question');
}

it('copies only message text and reports permission failure without exposing tool data', async () => {
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    const writeText = jest.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    const fixture = TestBed.createComponent(PuiChatMessageActionsComponent);
    try {
        const message: PuiChatMessage = {
            id: 'a',
            role: 'assistant',
            parts: [
                { type: 'reasoning', text: 'private' },
                { type: 'text', text: 'First' },
                {
                    type: 'tool-call',
                    callId: 'call',
                    name: 'read',
                    state: 'complete',
                    input: {},
                    result: { data: 'raw' },
                },
                { type: 'text', text: 'Second' },
                { type: 'file', name: 'Data', mediaType: 'text/plain', url: 'https://example.org/file' },
            ],
        };
        fixture.componentRef.setInput('chat', new Host().chat);
        fixture.componentRef.setInput('message', message);
        await fixture.whenStable();
        const button = fixture.debugElement.query(By.directive(PuiChatCopyDirective));
        const copy = button.injector.get(PuiChatCopyDirective);
        button.nativeElement.click();
        await fixture.whenStable();
        expect(writeText).toHaveBeenCalledWith('First\n\nSecond');
        expect(copy.state()).toBe('copied');
        expect(fixture.nativeElement.querySelector('[role=status]').textContent).toContain('Copied');
        writeText.mockRejectedValueOnce(new Error('denied'));
        await copy.copy();
        await fixture.whenStable();
        expect(copy.state()).toBe('failed');
        expect(fixture.nativeElement.textContent).toContain('manually');
        fixture.componentRef.setInput('message', { ...message, parts: [{ type: 'data', name: 'summary', data: {} }] });
        await fixture.whenStable();
        expect(fixture.debugElement.query(By.directive(PuiChatCopyDirective))).toBeNull();
    } finally {
        fixture.destroy();
        if (original) Object.defineProperty(navigator, 'clipboard', original);
        else Reflect.deleteProperty(navigator, 'clipboard');
    }
});

it('reveals the full inline form when editing a question near the edge of the viewport', async () => {
    const fixture = TestBed.createComponent(Host);
    const el: HTMLElement = fixture.nativeElement;
    await fixture.componentInstance.chat.send('Question');
    await fixture.whenStable();
    const original = Object.getOwnPropertyDescriptor(HTMLFormElement.prototype, 'scrollIntoView');
    const reveal = jest.fn();
    Object.defineProperty(HTMLFormElement.prototype, 'scrollIntoView', { configurable: true, value: reveal });
    try {
        el.querySelector<HTMLButtonElement>('button[aria-label="Edit message"]')?.click();
        await fixture.whenStable();
        const form = el.querySelector('pui-chat-message-actions form');
        expect(form?.querySelector('[type="submit"]')).toBeTruthy();
        expect(reveal.mock.contexts).toEqual([form]);
        expect(reveal).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' });
    } finally {
        if (original) Object.defineProperty(HTMLFormElement.prototype, 'scrollIntoView', original);
        else Reflect.deleteProperty(HTMLFormElement.prototype, 'scrollIntoView');
    }
});

it('edits on a new branch, cancels with Escape and keeps the next draft and old replies', async () => {
    const fixture = TestBed.createComponent(Host);
    const { chat, model, draft } = fixture.componentInstance;
    const el: HTMLElement = fixture.nativeElement;
    const action = (label: string) => {
        const button = el.querySelector<HTMLButtonElement>('button[aria-label="' + label + '"]');
        if (!button) throw new Error('Missing ' + label);
        button.click();
        return fixture.whenStable();
    };
    const editor = () => {
        const box = el.querySelector<HTMLTextAreaElement>('textarea[aria-label="Edit message"]');
        if (!box) throw new Error('Missing editor');
        return box;
    };
    await chat.send('Question');
    await fixture.whenStable();
    const original = chat.messages();
    await action('Edit message');
    expect(document.activeElement).toBe(editor());
    expect(editor().value).toBe('Question');
    const press = (key: string, modifiers: KeyboardEventInit = {}) =>
        editor().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...modifiers }));
    expect(press('Enter', { isComposing: true })).toBe(true);
    expect(press('Enter', { shiftKey: true })).toBe(true);
    expect(press('Escape')).toBe(false);
    await fixture.whenStable();
    expect(document.activeElement).toBe(el.querySelector('button[aria-label="Edit message"]'));
    expect(chat.messages()).toEqual(original);
    await action('Edit message');
    const box = editor();
    box.value = 'Revised';
    box.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(press('Enter')).toBe(false);
    await fixture.whenStable();
    expect(chat.messages()[0].parts[0]).toEqual({ type: 'text', text: 'Revised' });
    expect(el.textContent).toContain('Version 2 of 2');
    await action('Previous version');
    expect(chat.messages()).toEqual(original);
    await action('Next version');
    expect(model.requests).toHaveLength(2);
    await action('Ask again');
    expect(model.requests).toHaveLength(3);
    expect(chat.branches(chat.messages()[1].id)).toHaveLength(2);
    expect(draft()).toBe('My next question');
});

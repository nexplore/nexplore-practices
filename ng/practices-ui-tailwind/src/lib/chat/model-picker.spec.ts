import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { disabled, form, FormField } from '@angular/forms/signals';
import { expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { PuiScriptedChatModel } from '@nexplore/practices-ui-tailwind/chat-testing';
import { PuiChatController } from './controller';
import { PuiChatModelPickerComponent } from './model-picker';
import { PuiChatPromptInputComponent } from './prompt';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiChatModelPickerComponent, PuiChatPromptInputComponent, FormField],
    template: `
        <pui-chat-prompt-input [chat]="chat" [disabled]="blocked()" [(draft)]="draft">
            <pui-chat-model-picker
                slot="toolbar"
                [formField]="field"
                [options]="choices"
                [actions]="active() === 'local' ? [{ id: 'release', label: 'Release model' }] : []"
                (action)="lastAction.set($event)"
            />
        </pui-chat-prompt-input>
    `,
})
class Picker {
    readonly choices = [
        { id: 'initial', label: 'Example' },
        { id: 'other', label: 'Another model', disabled: true },
        { id: 'local', label: 'Local', description: 'Runs on this device' },
    ];
    readonly active = signal('initial');
    readonly lastAction = signal('');
    readonly locked = signal(false);
    readonly blocked = signal(false);
    readonly draft = signal('Keep my question');
    readonly field = form(this.active, (path) => disabled(path, this.locked));
    readonly chat = new PuiChatController({ model: new PuiScriptedChatModel(() => []) });
}

it('selects a model through Signal Forms and includes available commands in keyboard navigation', async () => {
    const fixture = TestBed.createComponent(Picker);
    const app = fixture.componentInstance;
    await fixture.whenStable();
    const host: HTMLElement = fixture.nativeElement;
    const trigger = host.querySelector<HTMLButtonElement>('pui-chat-model-picker > button');
    if (!trigger) throw new Error('No model picker');
    trigger.click();
    await fixture.whenStable();
    const options = document.querySelectorAll<HTMLButtonElement>('.pui-chat-model-menu [role=menuitemradio]');
    expect(options).toHaveLength(3);
    expect(document.querySelector('.pui-chat-model-menu [role=separator]')).toBeNull();
    expect(options[0].getAttribute('aria-checked')).toBe('true');
    expect(options[1].getAttribute('aria-disabled')).toBe('true');
    expect(options[2].textContent).toContain('Runs on this device');
    options[2].click();
    await fixture.whenStable();
    expect(app.active()).toBe('local');
    expect(trigger.textContent).toContain('Local');
    trigger.click();
    await fixture.whenStable();
    const action = document.querySelector<HTMLButtonElement>('.pui-chat-model-menu [role=menuitem]');
    if (!action) throw new Error('Missing extra action');
    const menu = document.querySelector('.pui-chat-model-menu');
    menu?.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', keyCode: 35, bubbles: true, cancelable: true }));
    await fixture.whenStable();
    expect(document.activeElement).toBe(action);
    action.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, bubbles: true, cancelable: true }));
    await fixture.whenStable();
    expect(app.lastAction()).toBe('release');
    expect(app.active()).toBe('local');
    expect(document.querySelector('.pui-chat-model-menu')).toBeNull();
    app.locked.set(true);
    await fixture.whenStable();
    expect(trigger.disabled).toBe(true);
    expect(app.chat.messages()).toEqual([]);
    expect(app.draft()).toBe('Keep my question');
});

it('keeps the model control available while the composer cannot send and restores the draft when ready', async () => {
    const fixture = TestBed.createComponent(Picker);
    const app = fixture.componentInstance;
    app.blocked.set(true);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const field = el.querySelector('textarea');
    const submit = el.querySelector<HTMLButtonElement>('button[type=submit]');
    expect(field?.disabled).toBe(true);
    expect(submit?.disabled).toBe(true);
    expect(el.querySelector<HTMLButtonElement>('pui-chat-model-picker button')?.disabled).toBe(false);
    el.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    expect(app.chat.messages()).toEqual([]);
    app.blocked.set(false);
    await fixture.whenStable();
    expect(field?.disabled).toBe(false);
    expect(submit?.disabled).toBe(false);
    expect(field?.value).toBe('Keep my question');
});

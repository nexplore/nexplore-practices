import {
    ChangeDetectionStrategy,
    Component,
    computed,
    Directive,
    ElementRef,
    input,
    model,
    viewChild,
} from '@angular/core';
import { disabled, form, FormField, required } from '@angular/forms/signals';
import { PuiButtonDirective } from '../button/button.directive';
import { PuiIconComponent } from '../icons/icon.component';
import { injectLabel } from '../labels/labels';
import type { PuiChatController } from './controller';

@Directive({
    selector: 'form[puiChatComposer]',
    exportAs: 'puiChatComposer',
    host: { class: 'pui-chat-composer', '(submit)': 'submit($event)', '(keydown)': 'onKey($event)' },
})
export class PuiChatComposerDirective {
    readonly chat = input.required<PuiChatController>({ alias: 'puiChatComposer' });
    readonly draft = model('');
    readonly disabled = input(false);
    readonly field = form(this.draft, (path) => {
        required(path);
        disabled(path, this.disabled);
    });
    readonly canSend = computed(
        () => !this.disabled() && !this.chat().busy() && this.field().valid() && !!this.draft().trim()
    );
    submit(event?: Event) {
        event?.preventDefault();
        if (!this.canSend()) return;
        const prompt = this.draft().trim();
        this.draft.set('');
        this.field().reset();
        void this.chat().send(prompt);
    }
    onKey(event: KeyboardEvent) {
        if (event.defaultPrevented || event.isComposing || !(event.target instanceof HTMLTextAreaElement)) return;
        if (event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey)
            this.submit(event);
        if (event.key === 'Escape' && this.chat().busy()) {
            event.preventDefault();
            event.stopPropagation();
            this.chat().stop();
        }
    }
}

@Directive({
    selector: 'button[puiChatStop]',
    host: {
        class: 'pui-chat-stop',
        type: 'button',
        '(click)': 'chat().stop()',
        '[attr.hidden]': 'chat().busy()?null:""',
    },
})
export class PuiChatStopDirective {
    readonly chat = input.required<PuiChatController>({ alias: 'puiChatStop' });
}

@Component({
    selector: 'pui-chat-prompt-input',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiChatComposerDirective, PuiChatStopDirective, PuiButtonDirective, PuiIconComponent, FormField],
    host: { class: 'pui-chat-prompt-input' },
    template: `
        <form
            [puiChatComposer]="chat()"
            [disabled]="disabled()"
            [(draft)]="draft"
            #composer="puiChatComposer"
            novalidate
            (submit)="focus()"
        >
            <ng-content select="[slot=prefix]" />
            <textarea
                #box
                rows="1"
                aria-keyshortcuts="Enter Shift+Enter Escape"
                [formField]="composer.field"
                [attr.aria-label]="label('Practices.Chat_prompt')"
                [placeholder]="label(placeholder())"
                dir="auto"
            ></textarea>
            <div class="pui-chat-composer-tools"><ng-content select="[slot=toolbar]" /></div>
            <ng-content select="[slot=actions]" />
            @if (chat().busy()) {
                <button
                    puiButton
                    [puiChatStop]="chat()"
                    (click)="focus()"
                    aria-keyshortcuts="Escape"
                    [title]="label('Practices.Chat_stop')"
                >
                    <pui-icon name="stop" size="xs" /><span class="sr-only">{{ label('Practices.Chat_stop') }}</span>
                </button>
            } @else {
                <button
                    puiButton
                    type="submit"
                    variant="primary"
                    [disabled]="!composer.canSend()"
                    [attr.aria-label]="label('Practices.Chat_send')"
                    [title]="label('Practices.Chat_send')"
                >
                    <pui-icon name="arrow-right" direction="up" size="s" />
                </button>
            }
        </form>
    `,
})
export class PuiChatPromptInputComponent {
    readonly chat = input.required<PuiChatController>();
    readonly disabled = input(false);
    readonly placeholder = input('Practices.Chat_prompt');
    readonly draft = model('');
    protected readonly label = injectLabel();
    private readonly box = viewChild.required<ElementRef<HTMLTextAreaElement>>('box');

    focus() {
        this.box().nativeElement.focus({ preventScroll: true });
    }
}

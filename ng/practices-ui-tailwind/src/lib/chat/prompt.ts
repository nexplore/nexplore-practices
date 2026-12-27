import { ChangeDetectionStrategy, Component, computed, Directive, input, model } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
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
    readonly field = form(this.draft, (path) => required(path));
    readonly canSend = computed(() => !this.chat().busy() && this.field().valid() && !!this.draft().trim());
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
        <form [puiChatComposer]="chat()" [(draft)]="draft" #composer="puiChatComposer" novalidate>
            <ng-content select="[slot=prefix]" />
            <textarea
                rows="1"
                [formField]="composer.field"
                [attr.aria-label]="label('Practices.Chat_prompt')"
                [placeholder]="label('Practices.Chat_prompt')"
            ></textarea>
            <ng-content select="[slot=actions]" />
            @if (chat().busy()) {
                <button puiButton [puiChatStop]="chat()">
                    {{ label('Practices.Chat_stop') }} <pui-icon name="close" size="xs" />
                </button>
            } @else {
                <button puiButton type="submit" variant="primary" [disabled]="!composer.canSend()">
                    {{ label('Practices.Chat_send') }} <pui-icon name="arrow-right" size="xs" />
                </button>
            }
        </form>
    `,
})
export class PuiChatPromptInputComponent {
    readonly chat = input.required<PuiChatController>();
    readonly draft = model('');
    protected readonly label = injectLabel();
}

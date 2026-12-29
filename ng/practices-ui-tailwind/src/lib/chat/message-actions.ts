import {
    afterRenderEffect,
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    Directive,
    DOCUMENT,
    ElementRef,
    inject,
    input,
    linkedSignal,
    signal,
    viewChild,
} from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { PuiButtonDirective } from '../button/button.directive';
import { PuiIconComponent } from '../icons/icon.component';
import { injectLabel } from '../labels/labels';
import type { PuiChatMessage } from './contracts';
import type { PuiChatController } from './controller';
import { PuiChatViewportComponent } from './viewport';

function messageText(message: PuiChatMessage) {
    return message.parts
        .filter((part) => part.type === 'text')
        .map((part) => part.text)
        .join('\n\n');
}

/** Copy only the answer or prompt. Tool payloads, reasoning and attachment URLs are never included. */
@Directive({
    selector: 'button[puiChatCopy]',
    exportAs: 'puiChatCopy',
    host: {
        class: 'pui-chat-copy',
        type: 'button',
        '[attr.data-state]': 'state()',
        '(click)': 'copy()',
    },
})
export class PuiChatCopyDirective {
    readonly message = input.required<PuiChatMessage>({ alias: 'puiChatCopy' });
    readonly text = computed(() => messageText(this.message()));
    private readonly result = linkedSignal<string, 'idle' | 'copied' | 'failed'>({
        source: this.text,
        computation: () => 'idle',
    });
    readonly state = this.result.asReadonly();
    private readonly document = inject(DOCUMENT);
    private readonly destroy = inject(DestroyRef);
    private timeout?: ReturnType<typeof setTimeout>;
    private attempt = 0;

    constructor() {
        this.destroy.onDestroy(() => clearTimeout(this.timeout));
    }

    async copy() {
        const value = this.text();
        if (!value.trim()) return;
        const attempt = ++this.attempt;
        clearTimeout(this.timeout);
        let outcome: 'copied' | 'failed' = 'failed';
        try {
            const clipboard = this.document.defaultView?.navigator.clipboard;
            if (clipboard) {
                await clipboard.writeText(value);
                outcome = 'copied';
            }
        } catch {
            // Clipboard permissions can change between clicks.
        }
        if (this.destroy.destroyed || attempt !== this.attempt || this.text() !== value) return;
        this.result.set(outcome);
        this.timeout = setTimeout(() => this.result.set('idle'), outcome === 'copied' ? 2000 : 5000);
    }
}

/** Opt in by projecting this row into the footer of a message. */
@Component({
    selector: 'pui-chat-message-actions',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'pui-chat-message-actions',
        '[attr.data-editing]': 'editing() ? "" : null',
        '[attr.data-current]': 'current() ? "" : null',
    },
    imports: [FormField, PuiButtonDirective, PuiIconComponent, PuiChatCopyDirective],
    template: `
        @if (editing()) {
            <form (submit)="submit($event)">
                <textarea
                    #editor
                    rows="2"
                    dir="auto"
                    [formField]="field"
                    [attr.aria-label]="label('Practices.Chat_edit')"
                    aria-keyshortcuts="Enter Shift+Enter Escape"
                    (keydown)="onKey($event)"
                ></textarea>
                <button puiButton size="small" type="button" (click)="cancel()">
                    {{ label('Practices.Chat_cancelEdit') }}
                </button>
                <button puiButton size="small" type="submit" variant="primary" [disabled]="!canSubmit()">
                    {{ label('Practices.Chat_sendEdit') }}
                </button>
            </form>
        } @else {
            @if (hasText() && !(current() && chat().busy() && message().role === 'assistant')) {
                <button
                    type="button"
                    [puiChatCopy]="message()"
                    #copy="puiChatCopy"
                    [attr.aria-label]="label('Practices.Chat_copy')"
                    [title]="label('Practices.Chat_copy')"
                >
                    <pui-icon [name]="copy.state() === 'copied' ? 'check' : 'copy'" size="xs" />
                </button>
                <span role="status" [attr.data-feedback]="copy.state()">
                    @if (copy.state() === 'copied') {
                        {{ label('Practices.Chat_copied') }}
                    }
                    @if (copy.state() === 'failed') {
                        {{ label('Practices.Chat_copyFailed') }}
                    }
                </span>
            }
            @if (!chat().busy()) {
                @if (message().role === 'user' && hasText()) {
                    <button
                        type="button"
                        #edit
                        [attr.aria-label]="label('Practices.Chat_edit')"
                        [title]="label('Practices.Chat_edit')"
                        (click)="beginEdit()"
                    >
                        <pui-icon name="edit" size="xs" />
                    </button>
                } @else if (current() && message().role === 'assistant') {
                    <button
                        type="button"
                        [attr.aria-label]="label('Practices.Chat_retry')"
                        [title]="label('Practices.Chat_retry')"
                        (click)="retry()"
                    >
                        <pui-icon name="retry" size="xs" />
                    </button>
                }
                @if (versions().length > 1 && index() >= 0) {
                    <div role="group" [attr.aria-label]="label('Practices.Chat_versions')">
                        <button
                            type="button"
                            [disabled]="index() === 0"
                            (click)="select(-1)"
                            [attr.aria-label]="label('Practices.Chat_previous')"
                            [title]="label('Practices.Chat_previous')"
                        >
                            <pui-icon name="chevron-left" size="xs" />
                        </button>
                        <span aria-hidden="true">{{ index() + 1 }} / {{ versions().length }}</span>
                        <span class="sr-only">{{
                            label('Practices.Chat_position', { index: index() + 1, count: versions().length })
                        }}</span>
                        <button
                            type="button"
                            [disabled]="index() === versions().length - 1"
                            (click)="select(1)"
                            [attr.aria-label]="label('Practices.Chat_next')"
                            [title]="label('Practices.Chat_next')"
                        >
                            <pui-icon name="chevron-right" size="xs" />
                        </button>
                    </div>
                }
            }
            <ng-content />
        }
    `,
})
export class PuiChatMessageActionsComponent {
    readonly chat = input.required<PuiChatController>();
    readonly message = input.required<PuiChatMessage>();
    protected readonly label = injectLabel();
    protected readonly hasText = computed(() => this.message().parts.some((p) => p.type === 'text' && p.text.trim()));
    protected readonly current = computed(() => {
        const messages = this.chat().messages();
        return messages[messages.length - 1]?.id === this.message().id;
    });
    protected readonly versions = computed(() => this.chat().branches(this.message().id));
    protected readonly index = computed(() => this.versions().findIndex((m) => m.id === this.message().id));
    protected readonly editing = linkedSignal({
        source: () => (this.chat().busy() ? undefined : this.message().id),
        computation: () => false,
    });
    private readonly draft = signal('');
    protected readonly field = form(this.draft, (p) => required(p));
    protected readonly canSubmit = computed(() => !this.chat().busy() && this.field().valid() && !!this.draft().trim());
    private readonly editor = viewChild<ElementRef<HTMLTextAreaElement>>('editor');
    private readonly edit = viewChild<ElementRef<HTMLButtonElement>>('edit');
    private readonly viewport = inject(PuiChatViewportComponent, { optional: true });
    private restore = false;

    constructor() {
        afterRenderEffect(() => {
            const box = this.editor()?.nativeElement;
            if (box) {
                box.focus({ preventScroll: true });
                box.setSelectionRange(box.value.length, box.value.length);
                box.form?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
            } else if (this.restore) {
                this.restore = false;
                this.edit()?.nativeElement.focus();
            }
        });
    }

    protected beginEdit() {
        this.draft.set(messageText(this.message()));
        this.editing.set(true);
    }

    protected onKey(event: KeyboardEvent) {
        if (event.isComposing || event.defaultPrevented) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            this.cancel();
        } else if (event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey) {
            this.submit(event);
        }
    }

    protected cancel() {
        this.restore = true;
        this.editing.set(false);
    }

    protected submit(event: Event) {
        event.preventDefault();
        if (!this.canSubmit()) return;
        this.viewport?.focus();
        void this.chat().edit(this.message().id, this.draft().trim());
        this.editing.set(false);
    }

    protected retry() {
        this.viewport?.focus();
        void this.chat().regenerate(this.message().id);
    }

    protected select(step: -1 | 1) {
        const version = this.versions()[this.index() + step];
        if (!version) return;
        this.viewport?.focus();
        this.chat().selectBranch(version.id);
    }
}

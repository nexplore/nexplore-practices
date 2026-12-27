import { NgTemplateOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    contentChildren,
    Directive,
    inject,
    input,
    output,
    TemplateRef,
} from '@angular/core';
import { PuiButtonDirective } from '../button/button.directive';
import { PuiBatchReviewComponent } from '../change-review/batch-review';
import { PuiIconComponent } from '../icons/icon.component';
import { injectLabel } from '../labels/labels';
import type {
    PuiChatApproval,
    PuiChatDecision,
    PuiChatMessage,
    PuiChatPart,
    PuiChatSource,
    PuiChatToolPart,
} from './contracts';
import type { PuiChatController } from './controller';
import { dataText } from './transcript';

/** Resolve absolute, credential-free web links only. */
export function puiChatLink(value: string): string | undefined {
    if (!/^https?:\/\//i.test(value)) return undefined;
    try {
        const url = new URL(value);
        return !url.username && !url.password && url.host ? url.href : undefined;
    } catch {
        return undefined;
    }
}

@Directive({ selector: 'ng-template[puiChatPart]' })
export class PuiChatPartDirective<T extends PuiChatPart['type']> {
    readonly type = input.required<T>({ alias: 'puiChatPart' });
    readonly template = inject(TemplateRef);
    static ngTemplateContextGuard<K extends PuiChatPart['type']>(
        _directive: PuiChatPartDirective<K>,
        _context: unknown
    ): _context is { $implicit: Extract<PuiChatPart, { type: K }> } {
        return true;
    }
}

@Component({
    selector: 'pui-chat-reasoning',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-chat-reasoning' },
    template: `<details>
        <summary>{{ label('Practices.Chat_reasoning') }}</summary>
        <p>{{ text() }}</p>
    </details>`,
})
export class PuiChatReasoningComponent {
    readonly text = input.required<string>();
    protected readonly label = injectLabel();
}

@Component({
    selector: 'pui-chat-sources',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-chat-sources' },
    imports: [PuiIconComponent],
    template: `
        <details>
            <summary>{{ label('Practices.Chat_sources') }} ({{ sources().length }})</summary>
            <ol>
                @for (source of sources(); track $index) {
                    <li>
                        @if (link(source.url); as url) {
                            <a [href]="url" rel="noopener noreferrer" target="_blank"
                                >{{ source.title || url }} <pui-icon name="external-link" size="xs"
                            /></a>
                        } @else {
                            {{ source.title }}
                        }
                    </li>
                }
            </ol>
        </details>
    `,
})
export class PuiChatSourcesComponent {
    readonly sources = input.required<readonly PuiChatSource[]>();
    protected readonly label = injectLabel();
    protected readonly link = puiChatLink;
}

@Component({
    selector: 'pui-chat-suggestions',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiButtonDirective],
    host: { class: 'pui-chat-suggestions', role: 'group', '[attr.aria-label]': "label('Practices.Chat_suggestions')" },
    template: `
        @for (suggestion of suggestions(); track $index) {
            <button puiButton size="small" (click)="choose.emit(suggestion)">{{ label(suggestion) }}</button>
        }
    `,
})
export class PuiChatSuggestionsComponent {
    readonly suggestions = input.required<readonly string[]>();
    readonly choose = output<string>();
    protected readonly label = injectLabel();
}

@Component({
    selector: 'pui-chat-approval',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-chat-approval' },
    imports: [PuiButtonDirective, PuiBatchReviewComponent],
    template: `
        <strong role="alert">{{ label('Practices.Chat_confirm', { name: label(request().title) }) }}</strong>
        @if (request().batch; as batch) {
            <pui-batch-review [review]="batch" (done)="respond(true)" (cancelled)="respond(false)" />
        } @else {
            @if (request().description; as description) {
                <p>{{ label(description) }}</p>
            }
            @if (request().input !== undefined) {
                <pre>{{ args() }}</pre>
            }
            <footer>
                <button puiButton (click)="respond(false)">{{ label('Practices.Chat_deny') }}</button>
                <button puiButton variant="primary" (click)="respond(true)">{{ label('Practices.Chat_allow') }}</button>
            </footer>
        }
    `,
})
export class PuiChatApprovalComponent {
    readonly request = input.required<PuiChatApproval>();
    readonly decision = output<PuiChatDecision>();
    protected readonly label = injectLabel();
    protected readonly args = computed(() => dataText(this.request().input));
    protected respond(approved: boolean) {
        this.decision.emit({ id: this.request().id, approved });
    }
}

@Component({
    selector: 'pui-chat-tool-call',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-chat-tool-call', '[attr.data-state]': 'part().state' },
    imports: [PuiChatApprovalComponent],
    template: `
        <details>
            <summary>
                <code>{{ part().name }}</code>
                <span>{{ label('Practices.Chat_' + (part().state === 'error' ? 'toolError' : part().state)) }}</span>
            </summary>
            <strong>{{ label('Practices.Chat_input') }}</strong>
            <pre>{{ args() }}</pre>
            @if (part().result) {
                <strong>{{ label('Practices.Chat_output') }}</strong>
                <pre>{{ result() }}</pre>
            }
        </details>
        @if (part().state === 'error') {
            <p role="alert">{{ result() }}</p>
        }
        @if (approval(); as request) {
            <pui-chat-approval [request]="request" (decision)="chat().respond($event)" />
        }
        <ng-content />
    `,
})
export class PuiChatToolCallComponent {
    readonly chat = input.required<PuiChatController>();
    readonly part = input.required<PuiChatToolPart>();
    protected readonly label = injectLabel();
    protected readonly approval = computed(() =>
        this.part().state === 'approval'
            ? this.chat()
                  .pendingApprovals()
                  .find((a) => a.callId === this.part().callId)
            : undefined
    );
    protected readonly args = computed(() => dataText(this.part().input));
    protected readonly result = computed(() => dataText(this.part().result?.data));
}

@Component({
    selector: 'pui-chat-message',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'pui-chat-message',
        role: 'article',
        '[attr.data-role]': 'message().role',
        '[attr.aria-label]': 'author()',
    },
    imports: [
        NgTemplateOutlet,
        PuiChatReasoningComponent,
        PuiChatSourcesComponent,
        PuiChatToolCallComponent,
        PuiIconComponent,
    ],
    template: `
        <header>{{ author() }}<ng-content select="[slot=actions]" /></header>
        @for (part of message().parts; track $index) {
            @if (template(part.type); as custom) {
                <ng-container [ngTemplateOutlet]="custom" [ngTemplateOutletContext]="{ $implicit: part }" />
            } @else {
                @switch (part.type) {
                    @case ('text') {
                        <p>{{ part.text }}</p>
                    }
                    @case ('reasoning') {
                        <pui-chat-reasoning [text]="part.text" />
                    }
                    @case ('tool-call') {
                        <pui-chat-tool-call [part]="part" [chat]="chat()" />
                    }
                    @case ('file') {
                        <span
                            ><pui-icon name="file" size="xs" />
                            @if (link(part.url); as url) {
                                <a [href]="url" rel="noopener noreferrer" target="_blank">{{ part.name }}</a>
                            } @else {
                                {{ part.name }}
                            }
                            <small>{{ part.mediaType }}</small></span
                        >
                    }
                    @case ('data') {
                        <details>
                            <summary>{{ part.name }}</summary>
                            <pre>{{ data(part.data) }}</pre>
                        </details>
                    }
                }
            }
        }
        @if (sources().length && !template('source')) {
            <pui-chat-sources [sources]="sources()" />
        }
        <ng-content select="[slot=footer]" />
    `,
})
export class PuiChatMessageComponent {
    readonly message = input.required<PuiChatMessage>();
    readonly chat = input.required<PuiChatController>();
    private readonly templates = contentChildren(PuiChatPartDirective);
    private readonly label = injectLabel();
    protected readonly author = computed(() => this.label('Practices.Chat_' + this.message().role));
    protected readonly sources = computed(() =>
        this.message().parts.filter((p): p is PuiChatSource => p.type === 'source')
    );
    protected readonly data = dataText;
    protected readonly link = puiChatLink;
    protected template(type: PuiChatPart['type']) {
        return this.templates().find((t) => t.type() === type)?.template;
    }
}

@Component({
    selector: 'pui-chat-status',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-chat-status', '[attr.data-status]': 'chat().status()' },
    template: `
        <span role="status" aria-atomic="true">
            @if (chat().status() !== 'error' && (chat().messages().length || chat().busy())) {
                {{ label('Practices.Chat_' + chat().status()) }}
            }
        </span>
        @if (chat().status() === 'error') {
            <span role="alert">{{ label('Practices.Chat_error') }}</span>
        }
    `,
})
export class PuiChatStatusComponent {
    readonly chat = input.required<PuiChatController>();
    protected readonly label = injectLabel();
}

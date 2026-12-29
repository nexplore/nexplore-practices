import { NgTemplateOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    contentChild,
    contentChildren,
    Directive,
    ElementRef,
    inject,
    InjectionToken,
    input,
    linkedSignal,
    output,
    Signal,
    TemplateRef,
} from '@angular/core';
import { PuiButtonDirective } from '../button/button.directive';
import { PuiBatchReviewComponent } from '../change-review/batch-review';
import type { PuiIconName } from '../icons/icon-names';
import { PuiIconComponent } from '../icons/icon.component';
import { injectLabel } from '../labels/labels';
import type {
    PuiChatApproval,
    PuiChatDecision,
    PuiChatMessage,
    PuiChatPart,
    PuiChatPrompt,
    PuiChatSource,
    PuiChatToolPart,
} from './contracts';
import type { PuiChatController } from './controller';
import { dataText } from './transcript';
import { PuiChatViewportComponent } from './viewport';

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
    imports: [PuiIconComponent],
    template: `<details>
        <summary><pui-icon name="chevron-right" size="xs" />{{ label('Practices.Chat_reasoning') }}</summary>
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
            <summary>
                <pui-icon name="chevron-right" size="xs" />{{ label('Practices.Chat_sources') }} ({{
                    sources().length
                }})
            </summary>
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

/** Labels can be localized independently of the prompt sent to the model. */
export interface PuiChatSuggestion {
    readonly label: string;
    readonly prompt?: PuiChatPrompt;
    readonly description?: string;
    readonly icon?: PuiIconName;
}

@Component({
    selector: 'pui-chat-suggestions',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconComponent],
    host: {
        class: 'pui-chat-suggestions',
        role: 'group',
        '[attr.aria-label]': "label('Practices.Chat_suggestions')",
        '[attr.data-layout]': "detailed() ? 'cards' : 'inline'",
    },
    template: `
        @for (item of items(); track $index) {
            <button
                type="button"
                [attr.aria-label]="label(item.label)"
                [attr.aria-description]="item.description ? label(item.description) : null"
                (click)="choose.emit(item.prompt ?? item.label)"
            >
                @if (item.icon; as icon) {
                    <pui-icon [name]="icon" size="s" />
                }
                <span>
                    {{ label(item.label) }}
                    @if (item.description; as description) {
                        <small>{{ label(description) }}</small>
                    }
                </span>
                @if (detailed()) {
                    <pui-icon name="arrow-right" size="xs" />
                }
            </button>
        }
    `,
})
export class PuiChatSuggestionsComponent {
    readonly suggestions = input.required<readonly (string | PuiChatSuggestion)[]>();
    readonly choose = output<PuiChatPrompt>();
    protected readonly label = injectLabel();
    protected readonly items = computed(() =>
        this.suggestions().map((s): PuiChatSuggestion => (typeof s === 'string' ? { label: s } : s))
    );
    protected readonly detailed = computed(() => this.items().some((item) => !!item.description));
}

/** A projected tool view owns its expanded presentation and the lifetime of its content. */
export interface PuiChatToolView {
    readonly canExpand: Signal<boolean>;
    expand(): void;
}
export const PUI_CHAT_TOOL_VIEW = new InjectionToken<PuiChatToolView>('PUI_CHAT_TOOL_VIEW');

/** Optional host copy. It never replaces the tool identifier or the captured arguments. */
export interface PuiChatToolSummary {
    readonly title: string;
    readonly description: string;
    /** Name the action taken by this one click, for example "Review products". */
    readonly approveLabel?: string;
}

export const PUI_CHAT_TOOL_SUMMARY = new InjectionToken<
    (name: string, input: unknown) => PuiChatToolSummary | undefined
>('PUI_CHAT_TOOL_SUMMARY');

@Component({
    selector: 'pui-chat-approval',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-chat-approval' },
    imports: [PuiButtonDirective, PuiBatchReviewComponent, PuiIconComponent],
    template: `
        <header>
            <pui-icon name="info" size="s" />
            <strong role="alert">{{
                label('Practices.Chat_confirm', { name: label(summary()?.title ?? request().title) })
            }}</strong>
        </header>
        @if (request().batch; as batch) {
            <pui-batch-review [review]="batch" (done)="respond(true)" (cancelled)="respond(false)" />
        } @else {
            @if (summary()?.description ?? request().description; as description) {
                <p dir="auto">{{ label(description) }}</p>
            }
            @if (request().input !== undefined) {
                <details [open]="!summary()" [attr.data-described]="summary() ? '' : null">
                    <summary>
                        <pui-icon name="chevron-right" size="xs" />
                        {{ label('Practices.Chat_requestDetails') }}
                        <code dir="ltr">{{ request().name }}</code>
                    </summary>
                    <pre dir="ltr">{{ args() }}</pre>
                </details>
            }
            <footer>
                <button puiButton type="button" (click)="respond(false)">{{ label('Practices.Chat_deny') }}</button>
                <button puiButton variant="primary" type="button" (click)="respond(true)">
                    {{ label(summary()?.approveLabel ?? 'Practices.Chat_allow') }}
                </button>
            </footer>
        }
    `,
})
export class PuiChatApprovalComponent {
    readonly request = input.required<PuiChatApproval>();
    readonly decision = output<PuiChatDecision>();
    protected readonly label = injectLabel();
    private readonly describe = inject(PUI_CHAT_TOOL_SUMMARY, { optional: true });
    protected readonly summary = computed(() => this.describe?.(this.request().name, this.request().input));
    protected readonly args = computed(() => dataText(this.request().input, 2));
    protected respond(approved: boolean) {
        this.decision.emit({ id: this.request().id, approved });
    }
}

@Component({
    selector: 'pui-chat-tool-call',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'pui-chat-tool-call',
        role: 'group',
        tabindex: '-1',
        '[attr.aria-label]': 'label(summary()?.title ?? part().name)',
        '[attr.data-state]': 'part().state',
        '[attr.data-view]': 'part().result?.view ? "" : null',
        '[attr.data-collapsed]': 'collapsed() ? "" : null',
    },
    imports: [PuiChatApprovalComponent, PuiIconComponent],
    template: `
        @if (approval(); as request) {
            <pui-chat-approval [request]="request" (decision)="respond($event)" />
        } @else {
            @let interactive = toolView()?.canExpand() || collapsed() || disclosure() !== undefined;
            @if (interactive) {
                @let toggle = label(collapsed() ? 'Practices.Chat_showView' : 'Practices.Chat_hideView');
                <button
                    class="pui-chat-view-toggle"
                    type="button"
                    [attr.aria-expanded]="!collapsed()"
                    [title]="toggle"
                    (click)="disclosure.set(!collapsed())"
                >
                    <pui-icon name="chevron-down" size="xs" />
                    <strong>{{ label(summary()?.title ?? part().name) }}</strong>
                    <span class="sr-only">{{ toggle }}</span>
                </button>
            }
            <details [attr.data-info]="interactive ? '' : null">
                <summary [title]="label('Practices.Chat_requestDetails')">
                    @if (interactive) {
                        <pui-icon name="info" size="xs" />
                        <span class="sr-only">{{ label('Practices.Chat_requestDetails') }}</span>
                    } @else {
                        <pui-icon [name]="icon()" size="xs" />
                        @if (summary(); as display) {
                            <strong>{{ label(display.title) }}</strong>
                        } @else {
                            <code dir="ltr">{{ part().name }}</code>
                        }
                        <span>{{ label(stateLabel()) }}</span>
                        <pui-icon name="chevron-down" size="xs" />
                    }
                </summary>
                @if (summary() || interactive) {
                    <code dir="ltr">{{ part().name }}</code>
                }
                <strong>{{ label('Practices.Chat_input') }}</strong>
                <pre dir="ltr">{{ args() }}</pre>
                @if (part().result) {
                    <strong>{{ label('Practices.Chat_output') }}</strong>
                    <pre dir="auto">{{ result() }}</pre>
                }
            </details>
        }
        <ng-content select="[slot=actions]">
            @if (!collapsed() && toolView()?.canExpand()) {
                <button
                    type="button"
                    slot="actions"
                    aria-haspopup="dialog"
                    [attr.aria-label]="label('Practices.Chat_expandView')"
                    [title]="label('Practices.Chat_expandView')"
                    (click)="toolView()?.expand()"
                >
                    <pui-icon name="expand" size="xs" />
                </button>
            }
        </ng-content>
        @if (part().state === 'error') {
            <p role="alert" dir="auto">{{ result() }}</p>
        }
        <div class="pui-chat-result" [hidden]="collapsed()"><ng-content /></div>
    `,
})
export class PuiChatToolCallComponent {
    readonly chat = input.required<PuiChatController>();
    readonly part = input.required<PuiChatToolPart>();
    private readonly viewport = inject(PuiChatViewportComponent, { optional: true });
    // A deliberate choice survives rotation. A new call uses the available space again.
    protected readonly disclosure = linkedSignal({
        source: () => this.part().callId,
        computation: (): boolean | undefined => undefined,
    });
    protected readonly toolView = contentChild(PUI_CHAT_TOOL_VIEW);
    protected readonly collapsed = computed(
        () =>
            !!this.toolView() &&
            this.part().state === 'complete' &&
            (this.disclosure() ?? this.viewport?.compact() ?? false)
    );
    private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

    protected respond(decision: PuiChatDecision) {
        this.element.focus({ preventScroll: true });
        this.chat().respond(decision);
    }
    protected readonly label = injectLabel();
    private readonly describe = inject(PUI_CHAT_TOOL_SUMMARY, { optional: true });
    protected readonly summary = computed(() => this.describe?.(this.part().name, this.part().input));
    protected readonly stateLabel = computed(() => {
        const part = this.part();
        if (part.state === 'complete' && part.result?.view) return 'Practices.Chat_interactive';
        return 'Practices.Chat_' + (part.state === 'error' ? 'toolError' : part.state);
    });
    protected readonly icon = computed(() => {
        switch (this.part().state) {
            case 'error':
                return 'error';
            case 'complete':
                return this.part().result?.view ? 'file' : 'check';
            case 'declined':
            case 'cancelled':
                return 'minus';
            case 'running':
                return 'spinner';
            default:
                return 'info';
        }
    });
    protected readonly approval = computed(() =>
        this.part().state === 'approval'
            ? this.chat()
                  .pendingApprovals()
                  .find((a) => a.callId === this.part().callId)
            : undefined
    );
    protected readonly args = computed(() => dataText(this.part().input, 2));
    protected readonly result = computed(() => dataText(this.part().result?.data, 2));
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
        <header>
            <ng-content select="[slot=avatar]" />
            <ng-content select="[slot=author]" />
            <ng-content select="[slot=actions]" />
        </header>
        <div class="pui-chat-message-body">
            @for (part of message().parts; track $index) {
                @if (template(part.type); as custom) {
                    <ng-container [ngTemplateOutlet]="custom" [ngTemplateOutletContext]="{ $implicit: part }" />
                } @else {
                    @switch (part.type) {
                        @case ('text') {
                            <p dir="auto">{{ part.text }}</p>
                        }
                        @case ('reasoning') {
                            <pui-chat-reasoning [text]="part.text" />
                        }
                        @case ('tool-call') {
                            <pui-chat-tool-call [part]="part" [chat]="chat()" />
                        }
                        @case ('file') {
                            <span class="pui-chat-file"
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
                                <summary><pui-icon name="chevron-right" size="xs" />{{ part.name }}</summary>
                                <pre>{{ data(part.data) }}</pre>
                            </details>
                        }
                    }
                }
            }
            @if (sources().length && !template('source')) {
                <pui-chat-sources [sources]="sources()" />
            }
            @if (waiting()) {
                <span class="pui-chat-waiting" aria-hidden="true"><i></i><i></i><i></i></span>
            }
        </div>
        <ng-content select="[slot=footer]" />
    `,
})
export class PuiChatMessageComponent {
    readonly message = input.required<PuiChatMessage>();
    readonly chat = input.required<PuiChatController>();
    private readonly templates = contentChildren(PuiChatPartDirective);
    private readonly label = injectLabel();
    protected readonly author = computed(() => this.label('Practices.Chat_' + this.message().role));
    protected readonly waiting = computed(() => {
        const message = this.message();
        if (message.role !== 'assistant' || this.chat().status() !== 'streaming') return false;
        if (message.parts.length && message.parts[message.parts.length - 1].type !== 'tool-call') return false;
        const turns = this.chat().messages();
        return turns[turns.length - 1]?.id === message.id;
    });
    protected readonly sources = computed(() =>
        this.message().parts.filter((p): p is PuiChatSource => p.type === 'source')
    );
    protected readonly data = (value: unknown) => dataText(value, 2);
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

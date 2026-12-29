import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    forwardRef,
    inject,
    Injector,
    signal,
    viewChild,
} from '@angular/core';
import { disabled, form, FormField } from '@angular/forms/signals';
import { PuiScriptedChatModel } from '@nexplore/practices-ui-tailwind/chat-testing';
import { Meta, StoryObj } from '@storybook/angular';
import { PuiActionRegistry } from '../actions/registry';
import { PuiAgentActivity, PuiAgentActivityComponent } from '../actions/activity';
import { PuiButtonDirective } from '../button/button.directive';
import { PuiIconComponent } from '../icons/icon.component';
import { PuiPaneGroupComponent, PuiPaneHandleComponent, PuiPaneComponent } from '../panes/panes';
import { PuiSheetComponent } from '../sheet/sheet';
import { PuiChatController } from './controller';
import { PuiChatHeaderComponent } from './header';
import { PuiChatCopyDirective, PuiChatMessageActionsComponent } from './message-actions';
import { PuiChatModelPickerComponent } from './model-picker';
import { PuiChatMessage } from './contracts';
import {
    PUI_CHAT_TOOL_SUMMARY,
    PUI_CHAT_TOOL_VIEW,
    PuiChatToolView,
    PuiChatApprovalComponent,
    PuiChatMessageComponent,
    PuiChatPartDirective,
    PuiChatSuggestion,
    PuiChatStatusComponent,
    PuiChatSuggestionsComponent,
    PuiChatReasoningComponent,
    PuiChatSourcesComponent,
    PuiChatToolCallComponent,
} from './parts';
import { PuiChatComposerDirective, PuiChatPromptInputComponent, PuiChatStopDirective } from './prompt';
import { puiChatActions } from './sources';
import { PuiChatViewportComponent, PuiChatViewportDirective } from './viewport';
import { PuiChatLayoutDirective, PuiChatPlacement, PuiChatWorkspaceComponent } from './workspace';

export default { title: 'PUI/Chat/Conversation' } satisfies Meta;

const advice = 'Use Select for a short list of familiar values. Use Combobox when typing is faster than scrolling.';
const examples = ['Select', 'Combobox'];
const source = {
    type: 'source',
    title: 'Combobox keyboard interaction',
    url: 'https://www.w3.org/WAI/ARIA/apg/patterns/combobox/',
} as const;
const reference: PuiChatMessage = {
    id: 'answer',
    role: 'assistant',
    parts: [
        { type: 'reasoning', text: 'Compared how people find an option in each control.' },
        { type: 'text', text: advice },
        {
            type: 'file',
            name: 'Local component registry',
            mediaType: 'application/json',
            url: 'http://localhost:3001/components.json',
        },
        source,
        { type: 'data', name: 'Controls', data: examples },
    ],
};
const answer = () =>
    new PuiChatController({
        model: new PuiScriptedChatModel(() => reference.parts.filter((part) => part.type !== 'tool-call')),
    });
export const MessageParts: StoryObj = {
    render: () => ({
        moduleMetadata: { imports: [PuiChatMessageComponent, PuiButtonDirective, PuiChatCopyDirective] },
        props: { chat: answer(), message: reference },
        template: `<pui-chat-message [chat]="chat" [message]="message">
            <div slot="footer" class="flex items-center gap-action-gap">
                <button puiButton size="small" [puiChatCopy]="message" #copy="puiChatCopy">Copy answer</button>
                <span role="status">
                    @if (copy.state() === 'copied') { Answer copied }
                    @if (copy.state() === 'failed') { Select the answer and copy it manually. }
                </span>
            </div>
        </pui-chat-message>`,
    }),
};
export const ToolWithSources: StoryObj = {
    render: () => ({
        moduleMetadata: { imports: [PuiChatReasoningComponent, PuiChatToolCallComponent, PuiChatSourcesComponent] },
        props: {
            chat: answer(),
            part: {
                type: 'tool-call',
                name: 'search_components',
                callId: '1',
                state: 'complete',
                input: { query: 'Combobox' },
                result: { data: { selector: 'pui-combobox' } },
            },
            sources: [source],
        },
        template: `<pui-chat-reasoning text="Checked how the Combobox handles keyboard input." />
            <pui-chat-tool-call [chat]="chat" [part]="part">
                <p>Type to find an option in <code>pui-combobox</code>.</p>
            </pui-chat-tool-call>
            <pui-chat-sources [sources]="sources" />`,
    }),
};

export const ReviewToolArguments: StoryObj = {
    render: () => {
        const answer = signal('');
        const describe = (name: string) =>
            name === 'open_example'
                ? {
                      title: 'Open Combobox',
                      description: 'Open the Combobox example beside this conversation.',
                      approveLabel: 'Open example',
                  }
                : undefined;
        return {
            moduleMetadata: {
                imports: [PuiChatApprovalComponent, PuiButtonDirective],
                providers: [{ provide: PUI_CHAT_TOOL_SUMMARY, useValue: describe }],
            },
            props: {
                answer,
                request: {
                    id: 'open-1',
                    callId: 'open-1',
                    name: 'open_example',
                    title: 'open_example',
                    input: { name: 'Combobox' },
                    origin: 'agent-chat',
                },
            },
            template: `<div class="mx-auto grid max-w-xl gap-action-gap">
                @if (answer()) {
                    <p role="status">{{answer()}}</p>
                    <button puiButton (click)="answer.set('')">Review again</button>
                } @else {
                    <pui-chat-approval [request]="request" (decision)="answer.set($event.approved ? 'Navigation approved.' : 'Navigation declined.')" />
                }
            </div>`,
        };
    },
};

@Component({
    selector: 'pui-guide-view-example',
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: PUI_CHAT_TOOL_VIEW, useExisting: forwardRef(() => GuideViewExample) }],
    imports: [PuiSheetComponent],
    template: `<p class="px-action-gap pb-action-gap m-0">Two ways to choose one option.</p>
        <pui-sheet titleKey="Select or Combobox?" side="auto" [(open)]="open">
            <dl class="gap-stack-gap grid grid-cols-2">
                <dt>Select</dt>
                <dd class="m-0">A short list of familiar choices</dd>
                <dt>Combobox</dt>
                <dd class="m-0">Type to narrow a long list</dd>
            </dl>
        </pui-sheet>`,
})
class GuideViewExample implements PuiChatToolView {
    readonly canExpand = signal(true);
    readonly open = signal(false);
    expand() {
        this.open.set(true);
    }
}

export const ExpandableToolView: StoryObj = {
    render: () => ({
        moduleMetadata: { imports: [PuiChatToolCallComponent, GuideViewExample] },
        props: {
            chat: answer(),
            part: {
                type: 'tool-call',
                callId: 'search_components',
                name: 'search_components',
                state: 'complete',
                input: { query: 'Select vs Combobox' },
                result: { data: examples, view: {} },
            },
        },
        template: `<pui-chat-tool-call [part]="part" [chat]="chat" class="mx-auto max-w-xl">
            <pui-guide-view-example />
        </pui-chat-tool-call>`,
    }),
};

@Component({
    selector: 'pui-chat-actions-example',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        PuiChatViewportComponent,
        PuiChatMessageComponent,
        PuiChatMessageActionsComponent,
        PuiChatStatusComponent,
        PuiChatPromptInputComponent,
        PuiChatModelPickerComponent,
        FormField,
    ],
    template: `
        <div class="gap-stack-gap mx-auto flex h-[min(38rem,80dvh)] max-w-xl flex-col">
            <pui-chat-viewport class="flex-1">
                @for (message of chat.messages(); track message.id) {
                    <pui-chat-message [chat]="chat" [message]="message">
                        @if (message.modelId) {
                            <span slot="author">{{ message.modelId === 'short' ? 'Brief' : 'Detailed' }}</span>
                        }
                        <pui-chat-message-actions slot="footer" [chat]="chat" [message]="message" />
                    </pui-chat-message>
                } @empty {
                    <p>Send a message to compare the response styles.</p>
                }
            </pui-chat-viewport>
            <pui-chat-status [chat]="chat" />
            <pui-chat-prompt-input [chat]="chat" placeholder="Ask about a component">
                <pui-chat-model-picker
                    slot="toolbar"
                    [formField]="picker"
                    [options]="choices"
                    [actions]="chat.messages().length ? [{ id: 'reset', label: 'Reset example' }] : []"
                    (action)="chat.clearHistory()"
                />
            </pui-chat-prompt-input>
        </div>
    `,
})
class MessageActionsExample {
    private readonly short = new PuiScriptedChatModel(() => [{ type: 'text', text: 'Try Combobox.' }], 'short');
    private readonly detailed = new PuiScriptedChatModel(() => [{ type: 'text', text: advice }], 'detailed');
    readonly choices = [
        { id: 'short', label: 'Brief', description: 'One suggestion' },
        { id: 'detailed', label: 'Detailed', description: 'Includes alternatives' },
    ];
    readonly choice = signal('short');
    readonly chat = new PuiChatController({
        model: computed(() => (this.choice() === 'short' ? this.short : this.detailed)),
    });
    readonly picker = form(this.choice, (field) => disabled(field, () => this.chat.busy()));

    constructor() {
        void this.chat.send('Which control should I use for a long list of cities?');
        inject(DestroyRef).onDestroy(() => this.chat.stop());
    }
}

export const MessageActionsAndModels: StoryObj = {
    render: () => ({ moduleMetadata: { imports: [MessageActionsExample] }, template: '<pui-chat-actions-example />' }),
};

export const CustomComposer: StoryObj = {
    render: () => ({
        moduleMetadata: {
            imports: [
                FormField,
                PuiButtonDirective,
                PuiChatViewportDirective,
                PuiChatMessageComponent,
                PuiChatPartDirective,
                PuiChatComposerDirective,
                PuiChatStopDirective,
                PuiChatStatusComponent,
            ],
        },
        props: { chat: answer() },
        template: `<div puiChatViewport>
            @for (message of chat.messages();track message.id) {
                <pui-chat-message [chat]="chat" [message]="message">
                    <ng-template puiChatPart="text" let-part><strong>{{part.text}}</strong></ng-template>
                </pui-chat-message>
            }
        </div>
        <pui-chat-status [chat]="chat" />
        <form [puiChatComposer]="chat" #prompt="puiChatComposer">
            <textarea [formField]="prompt.field" placeholder="Compare two components" aria-label="Component question"></textarea>
            <button puiButton type="submit" [disabled]="!prompt.canSend()">Ask</button>
            <button puiButton [puiChatStop]="chat">Stop</button>
        </form>`,
    }),
};

@Component({
    selector: 'pui-chat-review-example',
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [PuiActionRegistry, PuiAgentActivity],
    imports: [
        PuiAgentActivityComponent,
        PuiChatViewportComponent,
        PuiChatMessageComponent,
        PuiChatSuggestionsComponent,
        PuiChatStatusComponent,
        PuiChatPromptInputComponent,
    ],
    template: `<section class="gap-action-gap mx-auto grid max-w-2xl" aria-label="Component guide">
        <pui-chat-viewport class="max-h-96">
            @for (message of chat.messages(); track message.id) {
                <pui-chat-message [chat]="chat" [message]="message" />
            }
        </pui-chat-viewport>
        @if (!chat.busy()) {
            <pui-chat-suggestions [suggestions]="suggestions" (choose)="chat.send($event)" />
        }
        <pui-chat-status [chat]="chat" />
        <pui-chat-prompt-input [chat]="chat" placeholder="Ask about an example…" />
        @if (saved().length) {
            <p role="status">Saved in this story · {{ saved().join(' · ') }}</p>
        }
        <pui-agent-activity />
    </section>`,
})
class ReviewExample {
    readonly saved = signal<string[]>([]);
    readonly suggestions: readonly PuiChatSuggestion[] = [
        {
            label: 'Save examples',
            prompt: { text: 'Save examples', allowedTools: ['save_components'] },
            description: 'Choose the examples to keep',
            icon: 'file',
        },
        {
            label: 'Compare controls',
            prompt: { text: 'Compare controls', allowedTools: [] },
            description: 'See a reply with sources',
            icon: 'search',
        },
    ];
    private readonly registry = inject(PuiActionRegistry);
    readonly chat = new PuiChatController({
        sources: [puiChatActions(this.registry)],
        model: new PuiScriptedChatModel(({ messages }, step) => {
            const last = messages[messages.length - 1];
            if (last.role === 'tool')
                return [{ type: 'text', text: last.isError ? 'Review cancelled.' : 'Review finished.' }];
            if (last.role === 'user' && last.parts.some((p) => p.type === 'text' && p.text.startsWith('Save')))
                return [{ type: 'tool-call', name: 'save_components', callId: String(step), input: {} }];
            return reference.parts.filter((part) => part.type !== 'tool-call');
        }),
    });
    constructor() {
        const destroy = inject(DestroyRef);
        destroy.onDestroy(
            this.registry.register({
                id: 'save_components',
                title: 'Save examples',
                surfaces: ['chat'],
                annotations: { consequentialHint: true },
                run: () => ({
                    version: 1,
                    summary: 'Save examples for this visit',
                    rows: examples.map((name) => ({
                        id: name,
                        name,
                        kind: 'add',
                        changes: [{ kind: 'add', label: 'Form controls', text: name }],
                    })),
                }),
                commit: async (_, ids) => {
                    const selected = examples.filter((name) => ids.includes(name));
                    this.saved.update((items) => [...new Set([...items, ...selected])]);
                    return selected.map((id) => ({ id, status: 'applied' as const }));
                },
            })
        );
        destroy.onDestroy(() => this.chat.stop());
    }
}

export const ApprovalAndBatchReview: StoryObj = {
    render: () => ({ moduleMetadata: { imports: [ReviewExample] }, template: '<pui-chat-review-example />' }),
};

export const MinimizeAndResume: StoryObj = {
    render: () => ({
        moduleMetadata: { imports: [ReviewExample, PuiButtonDirective] },
        props: { open: signal(true) },
        template: `<p>Start a review or type a draft. Minimize the chat and reopen it to continue.</p>
            <button puiButton aria-controls="conversation" [attr.aria-expanded]="open()" (click)="open.set(!open())">
                {{ open() ? 'Minimize chat' : 'Resume chat' }}
            </button>
            <section id="conversation" aria-label="Guide chat" [hidden]="!open()">
                @defer (when open()) {
                    <pui-chat-review-example />
                }
            </section>`,
    }),
};

@Component({
    selector: 'pui-chat-workspace-example',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        FormField,
        PuiButtonDirective,
        PuiIconComponent,
        PuiChatWorkspaceComponent,
        PuiChatHeaderComponent,
        PuiChatMessageActionsComponent,
        PuiChatMessageComponent,
        PuiChatPromptInputComponent,
        PuiChatViewportComponent,
    ],
    template: `
        @let fullPage = view() === 'page';
        @let minimized = view() === 'minimized';
        <pui-chat-workspace
            #workspace
            [mode]="view() ?? placement()"
            [(sidebarWidth)]="width"
            style="--pui-chat-height:min(36rem, 70dvh)"
        >
            <main [hidden]="fullPage" class="gap-action-gap p-action-gap grid max-w-xl content-start">
                <div class="gap-stack-gap flex min-h-12 flex-wrap items-center justify-between">
                    <h2 class="text-xl font-semibold m-0">Design notes</h2>
                    @if (minimized) {
                        <button type="button" puiButton size="small" aria-controls="workspace-chat" (click)="resume()">
                            Open chat
                        </button>
                    }
                </div>
                <label class="gap-stack-gap grid">
                    Which control fits this form?
                    <textarea
                        #noteBox
                        [formField]="note"
                        rows="4"
                        class="p-action-gap border-border rounded-surface-md border"
                    ></textarea>
                </label>
            </main>
            <section
                slot="chat"
                [attr.role]="fullPage ? 'main' : 'complementary'"
                [attr.data-side]="side()"
                [hidden]="minimized"
                aria-label="Guide chat"
                id="workspace-chat"
            >
                <div class="gap-stack-gap flex h-full min-h-0 flex-col">
                    <pui-chat-header
                        [(side)]="side"
                        [placements]="fullPage ? [] : ['flyout', 'sidebar']"
                        (place)="placement.set($event)"
                        (expand)="view.set('page')"
                        (minimize)="view.set('minimized'); noteBox.focus()"
                    >
                        @if (fullPage) {
                            <button slot="leading" type="button" (click)="view.set(undefined)">
                                <pui-icon name="arrow-left" size="xs" />Back to notes
                            </button>
                        }
                        <strong>Guide chat</strong>
                    </pui-chat-header>
                    <pui-chat-viewport class="flex-1">
                        @for (message of chat.messages(); track message.id) {
                            <pui-chat-message [chat]="chat" [message]="message">
                                <pui-chat-message-actions slot="footer" [chat]="chat" [message]="message" />
                            </pui-chat-message>
                        } @empty {
                            @if (fullPage) {
                                <p>Return to the page to finish your note.</p>
                            } @else if (workspace.displayMode() === 'sidebar') {
                                <p>Drag the divider or use the arrow keys to resize chat.</p>
                            } @else if (workspace.canPin()) {
                                <p>Pin chat to keep both areas in view.</p>
                            } @else {
                                <p>Ask about a component while you edit your note.</p>
                            }
                        }
                    </pui-chat-viewport>
                    <pui-chat-prompt-input class="p-stack-gap" [chat]="chat" placeholder="Select or Combobox?" />
                </div>
            </section>
        </pui-chat-workspace>
    `,
})
class WorkspaceExample {
    private readonly injector = inject(Injector);
    private readonly composer = viewChild.required(PuiChatPromptInputComponent);
    readonly placement = signal<PuiChatPlacement>('flyout');
    readonly view = signal<'page' | 'minimized' | undefined>(undefined);
    readonly side = signal<'start' | 'end'>('end');
    readonly note = form(signal(''));
    readonly width = signal(28);
    readonly chat = new PuiChatController({
        model: new PuiScriptedChatModel(() => [{ type: 'text', text: advice }]),
    });

    resume() {
        this.view.set(undefined);
        afterNextRender(() => this.composer().focus(), { injector: this.injector });
    }
}

export const FloatingAndPinned: StoryObj = {
    parameters: { layout: 'fullscreen' },
    render: () => ({
        moduleMetadata: { imports: [WorkspaceExample] },
        template: '<pui-chat-workspace-example />',
    }),
};

export const CustomSidebar: StoryObj = {
    render: () => ({
        moduleMetadata: {
            imports: [
                PuiChatLayoutDirective,
                PuiPaneGroupComponent,
                PuiPaneHandleComponent,
                PuiPaneComponent,
                PuiChatViewportComponent,
                PuiChatMessageComponent,
                PuiChatPromptInputComponent,
            ],
        },
        props: { chat: answer(), width: signal(26), split: signal(0.4) },
        template: `<section [puiChatLayout]="'sidebar'" #layout="puiChatLayout" [(sidebarWidth)]="width" class="h-[clamp(26rem,70dvh,34rem)]">
            @let sizes = layout.sizes();
            @let wide = layout.canPin();
            <pui-pane-group [orientation]="wide ? 'horizontal' : 'vertical'"
                [minimum]="wide ? sizes.minimum : 0.25" [maximum]="wide ? sizes.maximum : 0.55"
                [resetRatio]="wide ? sizes.reset : 0.4" [ratio]="wide ? sizes.ratio : split()"
                (ratioChange)="wide ? layout.resize($event) : split.set($event)">
                <pui-pane titleKey="Form controls" class="p-action-gap">
                    <h2 class="m-0 text-xl font-semibold">Form controls</h2>
                    <ul class="my-stack-gap"><li>Select</li><li>Combobox</li></ul>
                    <p class="m-0 text-sm">Drag the divider or use the arrow keys. Enter resets the split.</p>
                </pui-pane>
                <pui-pane-handle class="aria-[orientation=vertical]:w-(--pui-chat-handle)" />
                <pui-pane titleKey="Guide chat">
                    <div class="flex h-full min-h-0 flex-col p-action-gap">
                        <strong>Guide chat</strong>
                        <pui-chat-viewport class="flex-1">
                            @for(message of chat.messages(); track message.id) {
                                <pui-chat-message [chat]="chat" [message]="message" />
                            } @empty { <p>Ask when to use Combobox.</p> }
                        </pui-chat-viewport>
                        <pui-chat-prompt-input [chat]="chat" />
                    </div>
                </pui-pane>
            </pui-pane-group>
        </section>`,
    }),
};

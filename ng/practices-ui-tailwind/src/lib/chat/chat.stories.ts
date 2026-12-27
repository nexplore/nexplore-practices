import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { PuiScriptedChatModel } from '@nexplore/practices-ui-tailwind/chat-testing';
import { Meta, StoryObj } from '@storybook/angular';
import { PuiActionRegistry } from '../actions/registry';
import { PuiAgentActivityComponent } from '../actions/activity';
import { PuiButtonDirective } from '../button/button.directive';
import { PuiChatController } from './controller';
import { PuiChatMessage } from './contracts';
import {
    PuiChatMessageComponent,
    PuiChatPartDirective,
    PuiChatStatusComponent,
    PuiChatSuggestionsComponent,
    PuiChatReasoningComponent,
    PuiChatSourcesComponent,
    PuiChatToolCallComponent,
} from './parts';
import { PuiChatComposerDirective, PuiChatPromptInputComponent, PuiChatStopDirective } from './prompt';
import { puiChatActions } from './sources';
import { PuiChatViewportComponent, PuiChatViewportDirective } from './viewport';

export default { title: 'PUI/Chat/Conversation' } satisfies Meta;

const reference: PuiChatMessage = {
    id: 'answer',
    role: 'assistant',
    parts: [
        { type: 'reasoning', text: 'Compared the stock of the two selected products.' },
        { type: 'text', text: 'There are 5 notebooks and 12 pens in stock.' },
        { type: 'file', name: 'Inventory', mediaType: 'text/csv', url: 'https://example.org/inventory.csv' },
        { type: 'source', title: 'Product catalog', url: 'https://example.org/catalog' },
        { type: 'data', name: 'Counts', data: { notebooks: 5, pens: 12 } },
    ],
};
const answer = () =>
    new PuiChatController({
        model: new PuiScriptedChatModel(() => reference.parts.filter((part) => part.type !== 'tool-call')),
    });
export const MessageParts: StoryObj = {
    render: () => ({
        moduleMetadata: { imports: [PuiChatMessageComponent] },
        props: { chat: answer(), message: reference },
        template: '<pui-chat-message [chat]="chat" [message]="message" />',
    }),
};
export const ToolWithSources: StoryObj = {
    render: () => ({
        moduleMetadata: { imports: [PuiChatReasoningComponent, PuiChatToolCallComponent, PuiChatSourcesComponent] },
        props: {
            chat: answer(),
            part: {
                type: 'tool-call',
                name: 'stock',
                callId: '1',
                state: 'complete',
                input: { query: 'notebook' },
                result: { data: { stock: 5 } },
            },
            sources: [{ type: 'source', title: 'Product catalog', url: 'https://example.org/catalog' }],
        },
        template: `<pui-chat-reasoning text="Checked the product catalog for available stock." />
            <pui-chat-tool-call [chat]="chat" [part]="part">
                <p>5 notebooks are available.</p>
            </pui-chat-tool-call>
            <pui-chat-sources [sources]="sources" />`,
    }),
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
            <textarea [formField]="prompt.field" placeholder="Check the inventory" aria-label="Product question"></textarea>
            <button puiButton type="submit" [disabled]="!prompt.canSend()">Ask</button>
            <button puiButton [puiChatStop]="chat">Stop</button>
        </form>`,
    }),
};

@Component({
    selector: 'pui-chat-review-example',
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [PuiActionRegistry],
    imports: [
        PuiAgentActivityComponent,
        PuiChatViewportComponent,
        PuiChatMessageComponent,
        PuiChatSuggestionsComponent,
        PuiChatStatusComponent,
        PuiChatPromptInputComponent,
    ],
    template: `<pui-chat-viewport>
            @for (message of chat.messages(); track message.id) {
                <pui-chat-message [chat]="chat" [message]="message" />
            }
        </pui-chat-viewport>
        @if (!chat.busy()) {
            <pui-chat-suggestions [suggestions]="['Review two products', 'Check stock']" (choose)="chat.send($event)" />
        }
        <pui-chat-status [chat]="chat" />
        <pui-chat-prompt-input [chat]="chat" />
        <pui-agent-activity />`,
})
class ReviewExample {
    private readonly registry = inject(PuiActionRegistry);
    readonly chat = new PuiChatController({
        sources: [puiChatActions(this.registry)],
        model: new PuiScriptedChatModel(({ messages }, step) => {
            const last = messages[messages.length - 1];
            if (last.role === 'tool')
                return [{ type: 'text', text: last.isError ? 'Review cancelled.' : 'Review finished.' }];
            if (last.role === 'user' && last.parts.some((p) => p.type === 'text' && p.text.startsWith('Review')))
                return [{ type: 'tool-call', name: 'publish', callId: String(step), input: {} }];
            return reference.parts.filter((part) => part.type !== 'tool-call');
        }),
    });
    constructor() {
        const destroy = inject(DestroyRef);
        destroy.onDestroy(
            this.registry.register({
                id: 'publish',
                title: 'Publish products',
                surfaces: ['chat'],
                annotations: { consequentialHint: true },
                run: () => ({
                    version: 1,
                    summary: 'Publish inventory',
                    rows: ['Notebook', 'Pen'].map((name) => ({
                        id: name,
                        name,
                        kind: 'update',
                        changes: [{ kind: 'status', label: 'Visibility', from: 'Draft', to: 'Published' }],
                    })),
                }),
                commit: async (_, ids) => ids.map((id) => ({ id, status: 'applied' })),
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
            <section id="conversation" aria-label="Inventory chat" [hidden]="!open()">
                @defer (when open()) {
                    <pui-chat-review-example />
                }
            </section>`,
    }),
};

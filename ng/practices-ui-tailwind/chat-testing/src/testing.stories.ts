import { PuiButtonDirective, PuiChatController, PuiChatMessageComponent } from '@nexplore/practices-ui-tailwind';
import { Meta, StoryObj } from '@storybook/angular';
import { PuiFakeChatTools, PuiScriptedChatModel } from './index';

export default { title: 'PUI/Chat/Testing' } satisfies Meta;

export const ScriptedRead: StoryObj = {
    render: () => {
        const inventory = new PuiFakeChatTools([
            {
                name: 'stock',
                description: 'Read available stock',
                inputSchema: { type: 'object' },
                annotations: { readOnlyHint: true },
                execute: async () => ({ data: '12 pens' }),
            },
        ]);
        const model = new PuiScriptedChatModel(({ messages }, index) => {
            const last = messages[messages.length - 1];
            return last.role === 'tool'
                ? [{ type: 'text', text: last.text }]
                : [{ type: 'tool-call', name: 'stock', callId: String(index), input: {} }];
        });
        const chat = new PuiChatController({ model, sources: [inventory] });
        return {
            moduleMetadata: { imports: [PuiButtonDirective, PuiChatMessageComponent] },
            props: { chat, inventory, model },
            template: `<button puiButton [disabled]="chat.busy()" (click)="chat.send('How many pens?')">Check stock</button>
                @for (message of chat.messages(); track message.id) {
                    <pui-chat-message [chat]="chat" [message]="message" />
                }
                <p>Recorded model requests {{model.requests.length}} · Tool calls {{inventory.calls.length}}</p>`,
        };
    },
};

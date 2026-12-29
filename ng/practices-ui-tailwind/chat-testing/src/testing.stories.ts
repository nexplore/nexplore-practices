import { PuiButtonDirective, PuiChatController, PuiChatMessageComponent } from '@nexplore/practices-ui-tailwind';
import { Meta, StoryObj } from '@storybook/angular';
import { PuiFakeChatTools, PuiScriptedChatModel } from './index';

export default { title: 'PUI/Chat/Testing' } satisfies Meta;

export const ScriptedRead: StoryObj = {
    render: () => {
        const guide = new PuiFakeChatTools([
            {
                name: 'current_page',
                description: 'Describe the current guide page',
                inputSchema: { type: 'object' },
                annotations: { readOnlyHint: true },
                execute: async () => ({
                    data: 'Testing a conversation with a scripted model and a recorded tool call.',
                }),
            },
        ]);
        const model = new PuiScriptedChatModel(({ messages }, index) => {
            const last = messages[messages.length - 1];
            return last.role === 'tool'
                ? [{ type: 'text', text: last.text }]
                : [{ type: 'tool-call', name: 'current_page', callId: String(index), input: {} }];
        });
        const chat = new PuiChatController({ model, sources: [guide] });
        return {
            moduleMetadata: { imports: [PuiButtonDirective, PuiChatMessageComponent] },
            props: { chat, guide, model },
            template: `<button puiButton [disabled]="chat.busy()" (click)="chat.send('What does this story show?')">Explain this story</button>
                @for (message of chat.messages(); track message.id) {
                    <pui-chat-message [chat]="chat" [message]="message" />
                }
                <p>Recorded model requests {{model.requests.length}} · Tool calls {{guide.calls.length}}</p>`,
        };
    },
};

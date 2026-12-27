import {
    PuiChatController,
    PuiChatMessageComponent,
    PuiChatPromptInputComponent,
    PuiChatStatusComponent,
} from '@nexplore/practices-ui-tailwind';
import { Meta, StoryObj } from '@storybook/angular';
import { PuiEndpointChatModel } from './index';

export default { title: 'PUI/Chat/Endpoint' } satisfies Meta;

export const LocalResponse: StoryObj = {
    render: () => {
        const model = new PuiEndpointChatModel({
            id: 'example',
            url: '/example/messages',
            capabilities: { tools: false },
            fetch: async () => {
                const data = ['Your ', 'message ', 'arrived.'].map(
                    (text) => 'data: ' + JSON.stringify({ type: 'text', text }) + '\n\n'
                );
                return new Response(data.join('') + 'data: [DONE]\n\n', {
                    headers: { 'Content-Type': 'text/event-stream' },
                });
            },
        });
        return {
            moduleMetadata: { imports: [PuiChatMessageComponent, PuiChatStatusComponent, PuiChatPromptInputComponent] },
            props: { chat: new PuiChatController({ model }) },
            template: `<p>This example reads a local event stream. No message leaves the page.</p>
                @for (message of chat.messages(); track message.id) {
                    <pui-chat-message [chat]="chat" [message]="message" />
                }
                <pui-chat-status [chat]="chat" /><pui-chat-prompt-input [chat]="chat" />`,
        };
    },
};

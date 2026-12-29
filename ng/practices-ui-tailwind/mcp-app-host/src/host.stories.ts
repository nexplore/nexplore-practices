import { signal } from '@angular/core';
import { PuiButtonDirective, PuiChatApprovalComponent } from '@nexplore/practices-ui-tailwind';
import type { PuiMcpAppView } from '@nexplore/practices-ui-tailwind/chat-mcp';
import { Meta, StoryObj } from '@storybook/angular';
import { PUI_MCP_SANDBOX_URL, PuiMcpAppFrameComponent, PuiMcpViewRequests } from './index';

export default { title: 'PUI/Chat/App host' } satisfies Meta;

function fixture(): PuiMcpAppView {
    return {
        tool: 'review',
        uri: 'ui://example/bookmarks.html',
        input: {},
        result: { content: [] },
        appTools: ['review.commit'],
        load: async () => {
            throw new Error('Example of an unavailable resource');
        },
        call: async () => ({ content: [{ type: 'text', text: 'Approved' }] }),
    };
}

export const ViewRequests: StoryObj = {
    render: () => {
        const signalForView = new AbortController().signal;
        const draft = signal('');
        const outcome = signal('');
        const requests = new PuiMcpViewRequests(fixture(), (value) => draft.set(value), signalForView);
        const suggest = () =>
            requests.suggest({ role: 'user', content: [{ type: 'text', text: 'Show my saved examples' }] });
        const apply = async () => {
            outcome.set('');
            const result = await requests.call('review.commit', { ids: ['Select', 'Combobox'] }, signalForView);
            outcome.set(result.isError ? 'Declined' : 'Approved');
        };
        return {
            moduleMetadata: { imports: [PuiChatApprovalComponent, PuiButtonDirective] },
            props: { requests, draft, outcome, suggest, apply },
            template: `<section class="mx-auto grid max-w-xl gap-action-gap">
                <div class="flex flex-wrap gap-stack-gap">
                <button puiButton (click)="suggest()">Offer a draft</button>
                <button puiButton [disabled]="requests.request()" (click)="apply()">Request selection</button>
                </div>
                @if(draft()){<p>Unsent draft · {{draft()}}</p>}
                @if(requests.request();as request){
                    @if(requests.presenting()) {
                        <button puiButton (click)="requests.setVisible(false)">Hide review</button>
                        <pui-chat-approval [request]="request" (decision)="requests.respond($event)" />
                    } @else {
                        <p role="status">Waiting for your decision</p>
                        <button puiButton (click)="requests.setVisible(true); requests.resume()">Resume review</button>
                    }
                }
                <p role="status">{{outcome()}}</p></section>`,
        };
    },
};

export const UnavailableView: StoryObj = {
    render: () => ({
        moduleMetadata: {
            imports: [PuiMcpAppFrameComponent],
            providers: [{ provide: PUI_MCP_SANDBOX_URL, useValue: 'https://sandbox.example.org/sandbox.html' }],
        },
        props: { view: fixture() },
        template: `<p>When a resource cannot be read, the host leaves the sandbox closed.</p>
            <pui-mcp-app-frame [view]="view" />`,
    }),
};

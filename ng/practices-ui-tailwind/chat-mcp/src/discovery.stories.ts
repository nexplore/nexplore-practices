import { signal } from '@angular/core';
import type { Tool } from '@modelcontextprotocol/client';
import { PuiButtonDirective } from '@nexplore/practices-ui-tailwind';
import { Meta, StoryObj } from '@storybook/angular';
import { discoverPuiMcpTools, puiMcpView } from './index';

export default { title: 'PUI/Chat/MCP tools' } satisfies Meta;

export const SeparateCatalogs: StoryObj = {
    render: () => {
        const uri = 'ui://example/bookmarks.html';
        const visible: Tool = { name: 'review', inputSchema: { type: 'object' }, _meta: { ui: { resourceUri: uri } } };
        const commit: Tool = {
            name: 'review.commit',
            inputSchema: { type: 'object' },
            _meta: { ui: { visibility: ['app'] } },
        };
        const model = signal('');
        const view = signal('');
        const discover = async () => {
            const signal = new AbortController().signal;
            const tools = await discoverPuiMcpTools(
                {
                    listTools: async () => ({ tools: [visible, commit] }),
                    callTool: async () => ({ content: [{ type: 'text', text: 'Proposal ready' }] }),
                    readResource: async () => ({ contents: [] }),
                },
                { viewTools: { review: ['review.commit'] } },
                signal
            );
            model.set(tools.map((t) => t.name).join(', '));
            const result = await tools[0].execute({}, signal);
            view.set(puiMcpView(result.view)?.appTools.join(', ') ?? '');
        };
        return {
            moduleMetadata: { imports: [PuiButtonDirective] },
            props: { model, view, discover },
            template: `<p>A fixture advertises a proposal and an app-only commit.</p>
                <button puiButton (click)="discover()">Inspect tool visibility</button>
                @if(model()){
                    <dl><dt>Offered to the model</dt><dd>{{model()}}</dd>
                        <dt>Available to the view with approval</dt><dd>{{view()}}</dd></dl>
                }`,
        };
    },
};

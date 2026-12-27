import { signal } from '@angular/core';
import { PuiButtonDirective } from '@nexplore/practices-ui-tailwind';
import { Meta, StoryObj } from '@storybook/angular';
import { PuiChatMarkdownComponent } from './index';

export default { title: 'PUI/Chat/Markdown' } satisfies Meta;

export const IncrementalText: StoryObj = {
    render: () => {
        const parts = [
            '## Available stock\n\n**Note',
            'book** · 5 left\n\n- Pen\n- Pencil\n\n',
            '[Catalog](https://example.org/catalog)\n\n',
            '<em>Literal HTML</em> and ![a product photo](https://example.org/photo.png)',
        ];
        const step = signal(1);
        return {
            moduleMetadata: { imports: [PuiButtonDirective, PuiChatMarkdownComponent] },
            props: { step, parts, next: () => step.update((i) => (i === parts.length ? 1 : i + 1)) },
            template: `<button puiButton (click)="next()">{{step()===parts.length?'Restart':'Append a chunk'}}</button>
                <pui-chat-markdown [text]="parts.slice(0,step()).join('')" [status]="step()===parts.length?'idle':'streaming'" />`,
        };
    },
};

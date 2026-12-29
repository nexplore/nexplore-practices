import { signal } from '@angular/core';
import { PuiButtonDirective } from '@nexplore/practices-ui-tailwind';
import { Meta, StoryObj } from '@storybook/angular';
import { PuiChatMarkdownComponent } from './index';

export default { title: 'PUI/Chat/Markdown' } satisfies Meta;

export const IncrementalText: StoryObj = {
    render: () => {
        const parts = [
            '## Choosing an option\n\n**Combo',
            'box** lets you search by typing.\n\n- Try Select for short lists\n- Use radio buttons for visible options\n\n',
            '[Combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)\n\n',
            '<em>Literal HTML</em> and ![the menu](https://example.org/menu.png)',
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

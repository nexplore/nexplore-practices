import { Meta, moduleMetadata, StoryObj } from '@storybook/angular';
import { PuiBadgeComponent } from './badge.component';

const meta: Meta = {
    title: 'PUI/badge',
    component: PuiBadgeComponent,
    tags: ['autodocs'],
    decorators: [
        moduleMetadata({
            imports: [PuiBadgeComponent],
        }),
    ],
};

export default meta;
type Story = StoryObj;

export const Variants: Story = {
    render: () => ({
        template: `
            <div class="flex flex-wrap items-center gap-2">
                <pui-badge variant="default">Default</pui-badge>
                <pui-badge variant="secondary">Secondary</pui-badge>
                <pui-badge variant="outline">Outline</pui-badge>
                <pui-badge variant="success">Success</pui-badge>
                <pui-badge variant="destructive">Destructive</pui-badge>
                <pui-badge variant="outline" size="sm">Small</pui-badge>
            </div>
        `,
    }),
};

import { Meta, moduleMetadata, StoryObj } from '@storybook/angular';
import { PuiSeparatorComponent } from './separator.component';

const meta: Meta = {
    title: 'PUI/separator',
    component: PuiSeparatorComponent,
    tags: ['autodocs'],
    decorators: [
        moduleMetadata({
            imports: [PuiSeparatorComponent],
        }),
    ],
};

export default meta;
type Story = StoryObj;

export const HorizontalAndVertical: Story = {
    render: () => ({
        template: `
            <div class="flex max-w-md flex-col gap-3">
                <div>Section A</div>
                <pui-separator />
                <div>Section B</div>
                <div class="flex h-6 items-center gap-3">
                    <span>Left</span>
                    <pui-separator orientation="vertical" [decorative]="false" />
                    <span>Right</span>
                </div>
            </div>
        `,
    }),
};

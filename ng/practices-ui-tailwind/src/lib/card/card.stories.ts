import { Meta, moduleMetadata, StoryObj } from '@storybook/angular';
import { PuiBadgeComponent } from '../badge/badge.component';
import { PuiButtonDirective } from '../button/button.directive';
import { PUI_CARD, PuiCardComponent } from './card.component';

const meta: Meta = {
    title: 'PUI/card',
    component: PuiCardComponent,
    tags: ['autodocs'],
    decorators: [
        moduleMetadata({
            imports: [PUI_CARD, PuiBadgeComponent, PuiButtonDirective],
        }),
    ],
};

export default meta;
type Story = StoryObj;

export const Default: Story = {
    render: () => ({
        template: `
            <pui-card class="max-w-md">
                <header puiCardHeader>
                    <h3 puiCardTitle>Release status</h3>
                    <p puiCardDescription>Summary of the current deployment window.</p>
                    <pui-badge puiCardAction variant="success">Healthy</pui-badge>
                </header>
                <div puiCardContent>
                    <p class="m-0 text-sm">All services are operating normally with compact density supported via data-density.</p>
                </div>
                <footer puiCardFooter>
                    <button puiButton size="small" variant="primary">Inspect</button>
                    <button puiButton size="small" variant="secondary">Dismiss</button>
                </footer>
            </pui-card>
        `,
    }),
};

export const Variants: Story = {
    render: () => ({
        template: `
            <div class="grid gap-4 md:grid-cols-3">
                <pui-card variant="default">
                    <header puiCardHeader><h3 puiCardTitle>Default</h3></header>
                    <div puiCardContent>Surface with standard border.</div>
                </pui-card>
                <pui-card variant="subtle">
                    <header puiCardHeader><h3 puiCardTitle>Subtle</h3></header>
                    <div puiCardContent>Subtle surface tint.</div>
                </pui-card>
                <pui-card variant="outline">
                    <header puiCardHeader><h3 puiCardTitle>Outline</h3></header>
                    <div puiCardContent>Background with crisp border.</div>
                </pui-card>
            </div>
        `,
    }),
};

import { Meta, moduleMetadata, StoryObj } from '@storybook/angular';
import { PuiTabsComponent, PuiTabsOrientation, PuiTabSelectionItem } from './tabs.component';

type Args = {
    items: readonly PuiTabSelectionItem[];
    selectedItemId?: string;
    orientation?: PuiTabsOrientation;
    showBorder?: boolean;
};

const meta: Meta<Args> = {
    title: 'PUI/tabs',
    component: PuiTabsComponent,
    tags: ['autodocs'],
    decorators: [
        moduleMetadata({
            imports: [PuiTabsComponent],
        }),
    ],
    render: (args) => ({
        props: { ...args },
        template: `
            <pui-tabs
                ariaLabel="Example sections"
                [items]="items"
                [selectedItemId]="selectedItemId ?? ''"
                [orientation]="orientation ?? 'horizontal'"
                [showBorder]="showBorder ?? true"
            />
        `,
    }),
};

export default meta;

type Story = StoryObj<Args>;

export const Default: Story = {
    args: {
        items: [
            { label: 'Overview', id: 'overview' },
            { label: 'Members', id: 'members' },
            { label: 'Settings', id: 'settings' },
        ],
    },
};

export const WithPreselectedAndDisabled: Story = {
    args: {
        items: [
            { label: 'Overview', id: 'overview' },
            { label: 'Billing (disabled)', id: 'billing', disabled: true },
            { label: 'Security', id: 'security' },
        ],
        selectedItemId: 'security',
    },
};

export const Vertical: Story = {
    args: {
        items: [
            { label: 'General', id: 'general' },
            { label: 'Appearance', id: 'appearance' },
            { label: 'Notifications', id: 'notifications' },
        ],
        orientation: 'vertical',
    },
};

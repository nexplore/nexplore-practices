import { RouterTestingModule } from '@angular/router/testing';
import { Meta, moduleMetadata, StoryObj } from '@storybook/angular';
import { PuiBreadcrumbComponent, PuiBreadcrumbItem } from './breadcrumb.component';
import { PuiBreadcrumbItemComponent } from './item/breadcrumb-item.component';

type Args = {
    items?: readonly PuiBreadcrumbItem[];
};

const meta: Meta<Args> = {
    title: 'PUI/breadcrumb',
    tags: ['autodocs'],
    decorators: [
        moduleMetadata({
            imports: [PuiBreadcrumbComponent, PuiBreadcrumbItemComponent, RouterTestingModule],
        }),
    ],
};

export default meta;

type Story = StoryObj<Args>;

export const Default: Story = {
    render: () => ({
        template: `
            <pui-breadcrumb>
                <pui-breadcrumb-item routerLink="/"></pui-breadcrumb-item>
                <pui-breadcrumb-item routerLink="/test">First level</pui-breadcrumb-item>
                <pui-breadcrumb-item routerLink="/test/test2">Second level</pui-breadcrumb-item>
                <pui-breadcrumb-item [active]="true">Current page</pui-breadcrumb-item>
            </pui-breadcrumb>
        `,
    }),
};

export const DataDriven: Story = {
    args: {
        items: [
            { href: '#home', isHome: true },
            { label: 'Workspace', href: '#workspace' },
            { label: 'Settings', href: '#settings' },
            { label: 'Tokens' },
        ],
    },
    render: (args) => ({
        props: args,
        template: `<pui-breadcrumb [items]="items" />`,
    }),
};

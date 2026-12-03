import { Component } from '@angular/core';
import type { IsActiveMatchOptions } from '@angular/router';
import { provideRouter, RouterModule } from '@angular/router';
import type { Meta, StoryObj } from '@storybook/angular';
import { applicationConfig, moduleMetadata } from '@storybook/angular';

import { PuibeFooterCopyrightDirective } from './footer-copyright.directive';
import { PuibeFooterMenuItemDirective } from './footer-menu-item.directive';
import { PuibeFooterComponent } from './footer.component';
import { PuibeFooterLanguageMenuItemDirective } from './footer-language-menu-item.directive';
import { PuibeSidenavFooterComponent } from './sidenav-footer.component';

/** Target of the footer links, so a click navigates without NG04002. */
@Component({ selector: 'puibe-footer-story-empty-route', standalone: true, template: '' })
class EmptyRouteComponent {}

type Args = {
    copyright: string;
    flexBreakpoint: 'md' | 'lg';
    footerMenuItems?: {
        label: string;
        routerLink?: string;
        routerLinkActiveOptions?: IsActiveMatchOptions;
        withAnimation?: boolean;
    }[];
};

const meta: Meta<Args> = {
    title: 'PUIBE/footer',
    component: PuibeFooterComponent,
    tags: ['autodocs'],
    argTypes: {
        copyright: { type: 'string' },
        flexBreakpoint: { type: { name: 'enum', value: ['md', 'lg'] }, defaultValue: 'md' },
        footerMenuItems: {
            type: {
                name: 'array',
                value: {
                    name: 'object',
                    value: {
                        label: { name: 'string' },
                        routerLink: { name: 'string' },
                        routerLinkActiveOptions: {
                            name: 'object',
                            value: {
                                matrixParams: { name: 'enum', value: ['exact', 'subset', 'ignored'] },
                                queryParams: { name: 'enum', value: ['exact', 'subset', 'ignored'] },
                                paths: { name: 'enum', value: ['exact', 'subset'] },
                                fragment: { name: 'enum', value: ['exact', 'ignored'] },
                            },
                        },
                        withAnimation: { name: 'boolean' },
                    },
                },
            },
        },
    },
    decorators: [
        moduleMetadata({
            imports: [
                PuibeFooterComponent,
                PuibeSidenavFooterComponent,
                PuibeFooterCopyrightDirective,
                PuibeFooterMenuItemDirective,
                PuibeFooterLanguageMenuItemDirective,
                RouterModule,
            ],
        }),
        // The routes have to be registered with the router of the application. Routes of a module in moduleMetadata
        // are not seen by it, so a click failed with NG04002.
        applicationConfig({
            providers: [
                provideRouter(
                    ['kontakt', 'datenschutz', 'impressum'].map((path) => ({ path, component: EmptyRouteComponent }))
                ),
            ],
        }),
    ],
    render: (args) => ({
        props: {
            ...args,
        },
        template: `
        <puibe-footer [flexBreakpoint]="flexBreakpoint">
            <span puibeFooterCopyright>{{ copyright }}</span>
            @for (menuItem of footerMenuItems; track menuItem) {
                <a puibeFooterMenuItem
                    [routerLink]="menuItem.routerLink"
                    [withAnimation]="menuItem.withAnimation"
                    [routerLinkActiveOptions]="menuItem.routerLinkActiveOptions">{{ menuItem.label }}</a>
            }
        </puibe-footer>`,
    }),
};

export default meta;

type Story = StoryObj<Args>;

export const Footer: Story = {
    args: {
        flexBreakpoint: 'md',
        copyright: '© 2019 - Kanton Bern',
        footerMenuItems: [
            {
                label: 'Kontakt',
                routerLink: '/kontakt',
                withAnimation: true,
            },
            {
                label: 'Datenschutz',
                routerLink: '/datenschutz',
                withAnimation: true,
            },
            {
                label: 'Impressum',
                routerLink: '/impressum',
            },
        ],
    },
};

export const FooterWithFlexBreakpointLg: Story = {
    args: {
        flexBreakpoint: 'lg',
        copyright: '© 2019 - Kanton Bern',
        footerMenuItems: [
            {
                label: 'Kontakt',
                routerLink: '/kontakt',
                withAnimation: true,
            },
            {
                label: 'Datenschutz',
                routerLink: '/datenschutz',
                withAnimation: true,
            },
            {
                label: 'Impressum',
                routerLink: '/impressum',
            },
        ],
    },
};

export const SidenavFooter: Story = {
    args: {
        copyright: '© 2019 - Kanton Bern',
        footerMenuItems: [
            {
                label: 'Kontakt',
                routerLink: '/kontakt',
                withAnimation: true,
            },
            {
                label: 'Datenschutz',
                routerLink: '/datenschutz',
                withAnimation: true,
            },
            {
                label: 'Impressum',
                routerLink: '/impressum',
            },
        ],
    },
    render: (args) => ({
        props: {
            ...args,
        },
        template: `
        <puibe-sidenav-footer>
            <span puibeFooterCopyright>{{ copyright }}</span>
            @for (menuItem of footerMenuItems; track menuItem) {
                <a puibeFooterMenuItem
                    [routerLink]="menuItem.routerLink"
                    [withAnimation]="menuItem.withAnimation"
                    [routerLinkActiveOptions]="menuItem.routerLinkActiveOptions">{{ menuItem.label }}</a>
            }
        </puibe-sidenav-footer>`,
    }),
};

import { Component } from '@angular/core';
import { provideRouter, withHashLocation } from '@angular/router';
import type { Meta, StoryObj } from '@storybook/angular';
import { applicationConfig, moduleMetadata } from '@storybook/angular';
import { PuibeArrowLinkComponent } from './arrow-link.component';

/** Target of the links and of the initial navigation, so the router finds a route (no NG04002). */
@Component({ selector: 'puibe-arrow-link-story-empty-route', standalone: true, template: '' })
class EmptyRouteComponent {}

type Args = {
    label: string;
    routerLink: string;
};

const meta: Meta<Args> = {
    title: 'PUIBE/arrow-link',
    component: PuibeArrowLinkComponent,
    tags: ['autodocs'],
    argTypes: {
        label: { type: 'string' },
        routerLink: { type: 'string' },
    },
    decorators: [
        // The wildcard route matches the initial navigation and the links; the hash location keeps the iframe URL.
        applicationConfig({
            providers: [provideRouter([{ path: '**', component: EmptyRouteComponent }], withHashLocation())],
        }),
        moduleMetadata({
            imports: [PuibeArrowLinkComponent],
        }),
    ],
    render: (args) => ({
        props: args,
        template: `<puibe-arrow-link [label]="label" [routerLink]="routerLink"></puibe-arrow-link>`,
    }),
};

export default meta;

type Story = StoryObj<Args>;

export const Default: Story = {
    args: { label: 'Zum Formular', routerLink: '/formular' },
};

export const List: Story = {
    render: () => ({
        template: `
        <div class="flex flex-col gap-4">
            <puibe-arrow-link label="Steuererklärung einreichen" routerLink="/steuern"></puibe-arrow-link>
            <puibe-arrow-link label="Adresse ändern" routerLink="/adresse"></puibe-arrow-link>
            <puibe-arrow-link label="Ein sehr langer Linktext, der auf kleinen Bildschirmen umbricht und trotzdem lesbar bleibt" routerLink="/lang"></puibe-arrow-link>
        </div>`,
    }),
};

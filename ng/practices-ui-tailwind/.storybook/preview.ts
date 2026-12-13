import { CommonModule } from '@angular/common';
import { provideRouter, withDisabledInitialNavigation } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { providePractices } from '@nexplore/practices-ui';
import { provideLucideIcons } from '@nexplore/practices-ui-tailwind/icons-lucide';
import { applicationConfig, componentWrapperDecorator, moduleMetadata } from '@storybook/angular';
import type { Decorator, Parameters } from '@storybook/angular';
import { DateService } from '../src/lib/date.service';
import { StorybookWrapperComponent } from '../src/stories/storybook-wrapper.component';

export const globalTypes = {
    appearance: {
        description: 'Color mode',
        toolbar: {
            icon: 'moon',
            dynamicTitle: true,
            items: [
                { value: 'light', title: 'Light' },
                { value: 'dark', title: 'Dark' },
            ],
        },
    },
    experience: {
        description: 'Interaction and layout preset',
        toolbar: {
            icon: 'contrast',
            dynamicTitle: true,
            items: [
                { value: 'touch', title: 'Touch' },
                { value: 'desktop', title: 'Desktop' },
            ],
        },
    },
};
export const initialGlobals = { experience: 'touch', appearance: 'light' };

export const parameters: Parameters = {
    actions: { argTypesRegex: '^on[A-Z].*' },
    controls: {
        matchers: {
            color: /(background|color)$/i,
            date: /Date$/,
        },
    },
};

export const decorators: Decorator[] = [
    (story, context) => {
        document.documentElement.dataset.experience = context.globals.experience === 'desktop' ? 'desktop' : 'touch';
        document.documentElement.dataset.theme = context.globals.appearance === 'dark' ? 'dark' : 'light';
        return story();
    },
    moduleMetadata({
        imports: [StorybookWrapperComponent, CommonModule],
    }),
    applicationConfig({
        providers: [
            DateService,
            provideTranslateService(),
            provideRouter([], withDisabledInitialNavigation()),
            providePractices(),
            provideLucideIcons(),
        ],
    }),
    componentWrapperDecorator(StorybookWrapperComponent, ({ title, name }) => ({
        storySection: title.split('/').pop(),
        storyExample: name === 'Default' ? title.split('/').pop() : name,
    })),
];

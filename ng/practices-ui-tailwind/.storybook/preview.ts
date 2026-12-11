import { CommonModule } from '@angular/common';
import { providePractices } from '@nexplore/practices-ui';
import { provideLucideIcons } from '@nexplore/practices-ui-tailwind/icons-lucide';
import { applicationConfig, componentWrapperDecorator, moduleMetadata } from '@storybook/angular';
import type { Decorator, Parameters } from '@storybook/angular';
import { DateService } from '../src/lib/date.service';
import { StorybookWrapperComponent } from '../src/stories/storybook-wrapper.component';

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
    moduleMetadata({
        imports: [StorybookWrapperComponent, CommonModule],
    }),
    applicationConfig({
        providers: [DateService, providePractices(), provideLucideIcons()],
    }),
    componentWrapperDecorator((story) => `<pui-storybook-wrapper>${story}</pui-storybook-wrapper>`),
];

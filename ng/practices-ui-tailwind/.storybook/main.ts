import { StorybookConfig } from '@storybook/angular';
import mainRoot from '../../.storybook/main';

const config: StorybookConfig = {
    ...mainRoot,
    stories: [
        '../src/**/*.mdx',
        '../src/**/*.stories.@(js|jsx|ts|tsx)',
        '../status/src/**/*.stories.@(js|jsx|ts|tsx)',
        '../portal/src/**/*.stories.@(js|jsx|ts|tsx)',
    ],
};
export default config;

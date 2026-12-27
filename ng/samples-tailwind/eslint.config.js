const nx = require('@nx/eslint-plugin');
const baseConfig = require('../eslint.config.js');
const puiPlugin = require('../practices-ui-tailwind/eslint-rules/index.cjs');

module.exports = [
    ...nx.configs['flat/angular'],
    ...nx.configs['flat/angular-template'],
    ...baseConfig,
    {
        files: ['**/*.ts'],
        plugins: { pui: puiPlugin },
        rules: {
            'pui/no-unsafe-html': 'error',
            'pui/app-tool-portable': 'error',
            'pui/define-app-tool-static': 'error',
        },
    },
    {
        files: ['src/**/*.ts'],
        languageOptions: {
            parserOptions: {
                project: './tsconfig.*?.json',
            },
        },
        rules: {
            '@angular-eslint/prefer-standalone': 'error',
            '@angular-eslint/prefer-on-push-component-change-detection': 'error',
            '@angular-eslint/prefer-host-metadata-property': 'error',
        },
    },
    {
        files: ['src/**/*.html'],
        plugins: { pui: puiPlugin },
        rules: {
            'pui/no-unsafe-html': 'error',
            'pui/no-host-class-binding-override': 'error',
            '@angular-eslint/template/alt-text': 'error',
            '@angular-eslint/template/click-events-have-key-events': 'error',
            '@angular-eslint/template/elements-content': 'error',
            '@angular-eslint/template/interactive-supports-focus': 'error',
            '@angular-eslint/template/role-has-required-aria': 'error',
            '@angular-eslint/template/valid-aria': 'error',
        },
    },
];

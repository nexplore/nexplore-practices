const nx = require('@nx/eslint-plugin');
const baseConfig = require('../eslint.config.js');

module.exports = [
    ...nx.configs['flat/angular'],
    ...nx.configs['flat/angular-template'],
    ...baseConfig,
    // after the base config, which configures the same rule for all projects
    {
        files: ['**/*.json'],
        rules: {
            '@nx/dependency-checks': [
                'error',
                {
                    // The schematics count: they use the devkit, ts-morph and minimatch at runtime
                    ignoredFiles: ['{projectRoot}/**/*.spec.ts', '{projectRoot}/eslint.config.{js,cjs,mjs}'],
                    // The app's CSS build uses it for the shipped stylesheets, no code imports it
                    ignoredDependencies: ['tailwindcss'],
                },
            ],
        },
        languageOptions: { parser: require('jsonc-eslint-parser') },
    },
    {
        ignores: ['**/icons/*.ts', '**/schematics/**/*.ts'],
    },
    {
        files: ['src/**/*.ts'],
        languageOptions: {
            parserOptions: {
                project: './tsconfig.*?.json',
            },
        },
        rules: {
            '@angular-eslint/directive-selector': [
                'warn',
                {
                    type: 'attribute',
                    prefix: 'pui',
                    style: 'camelCase',
                },
            ],
            '@angular-eslint/component-selector': [
                'error',
                {
                    type: 'element',
                    prefix: 'pui',
                    style: 'kebab-case',
                },
            ],
        },
    },
    {
        files: ['**/*.html'],
        // Override or add rules here
        rules: {},
    },
];


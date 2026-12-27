module.exports = {
    displayName: 'practices-ui-tailwind',
    preset: '../jest.preset.js',
    transform: {
        '^.+\\.(ts|mjs|js|html)$': [
            'jest-preset-angular',
            {
                tsconfig: '<rootDir>/tsconfig.spec.json',
                stringifyContentPathRegex: '\\.(html|svg)$',
            },
        ],
    },
    // This ESM-only peer exposes no require condition. Run its published implementation in the Angular transformer.
    moduleNameMapper: { '^streaming-markdown$': '<rootDir>/../node_modules/streaming-markdown/smd.js' },
    transformIgnorePatterns: ['node_modules/(?!streaming-markdown/|.*\\.mjs$)'],
    testPathIgnorePatterns: ['[/\\\\]practices-ui-tailwind[/\\\\]schematics[/\\\\]'],
    reporters: [
        'default',
        [
            'jest-junit',
            {
                outputDirectory: 'build/temp/test-results',
                outputName: 'practices-ui-tailwind-testresults.xml',
                suiteName: 'practices-ui-tests',
            },
        ],
    ],
};

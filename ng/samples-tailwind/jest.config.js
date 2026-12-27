module.exports = {
    displayName: 'samples-tailwind',
    preset: '../jest.preset.js',
    // The transport and registry integration tests run with node:test after packaging.
    testMatch: ['<rootDir>/src/**/*.spec.ts'],
    transform: {
        '^.+\\.(ts|mjs|js|html)$': [
            'jest-preset-angular',
            {
                tsconfig: '<rootDir>/tsconfig.spec.json',
                stringifyContentPathRegex: '\\.(html|svg)$',
            },
        ],
    },
    transformIgnorePatterns: ['node_modules/(?!.*\\.mjs$)'],
    modulePathIgnorePatterns: ['<rootDir>/dist'],
    reporters: [
        'default',
        [
            'jest-junit',
            {
                outputDirectory: '<rootDir>',
                outputName: 'samples-tailwind-testresults.xml',
                suiteName: 'samples-tailwind-tests',
            },
        ],
    ],
};

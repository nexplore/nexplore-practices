module.exports = {
    displayName: 'samples-tailwind',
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
    transformIgnorePatterns: ['node_modules/(?!.*\\.mjs$)'],
    modulePathIgnorePatterns: ['<rootDir>/dist'],
    reporters: [
        'default',
        [
            'jest-junit',
            {
                outputDirectory: 'build/temp/test-results',
                outputName: 'samples-tailwind-testresults.xml',
                suiteName: 'samples-tailwind-tests',
            },
        ],
    ],
};

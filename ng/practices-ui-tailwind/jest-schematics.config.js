// The schematics compile without `strict` (see tsconfig.schematics.json), so do their specs
const baseConfig = require('./jest.config.js');

module.exports = {
    ...baseConfig,
    transform: {
        '^.+\\.(ts|mjs|js|html)$': [
            'jest-preset-angular',
            { tsconfig: '<rootDir>/tsconfig.schematics.spec.json', stringifyContentPathRegex: '\\.(html|svg)$' },
        ],
    },
    testEnvironment: 'node',
    testPathIgnorePatterns: [],
    testMatch: ['<rootDir>/schematics/**/*.spec.ts'],
    moduleNameMapper: { '^ora$': '<rootDir>/jest-schematics.ora-stub.js' },
};

'use strict';

module.exports = {
    plugins: ['./stylelint-rules/index.cjs'],
    rules: {
        'declaration-no-important': true,
        'pui/no-raw-colors': true,
        'pui/no-magic-numbers': true,
        'pui/component-styles-in-layer': true,
        'pui/token-naming': true,
    },
};

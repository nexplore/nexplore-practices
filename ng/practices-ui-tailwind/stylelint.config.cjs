'use strict';

module.exports = {
    plugins: ['./stylelint-rules/index.cjs'],
    rules: {
        'declaration-no-important': true,
        'pui/no-raw-colors': true,
        'pui/no-magic-numbers': true,
        'pui/component-styles-in-layer': true,
        'pui/no-component-styles-in-entry': true,
        'pui/theme-custom-properties-only': true,
        'pui/token-naming': true,
        'pui/no-icon-url-in-css': true,
    },
};

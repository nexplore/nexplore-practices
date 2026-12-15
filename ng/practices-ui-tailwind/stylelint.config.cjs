'use strict';

module.exports = {
    plugins: ['./stylelint-rules/index.cjs'],
    overrides: [
        {
            files: ['src/lib/{*-shell,shell-core,panes,toolbar,sidebar,bottom-nav,action-bar,virtual-list}/**/*.css'],
            rules: { 'pui/container-layout': true },
        },
    ],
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

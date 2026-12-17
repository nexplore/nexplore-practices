/** @type {import('tailwindcss').Config} */

const path = require('path');
const plugin = require('tailwindcss/plugin');
const tooltipArrowPlugin = require('./tailwind-tooltip-arrow.plugin.cjs');
const scalePlugin = require('./tailwind-scale.plugin.cjs');

// Colors of the KTBE style guide, exposed as `text-*`, `bg-*`, `border-*`, ... utilities.
const colors = {
    transparent: 'transparent',
    red: '#EA161F',
    black: '#000000',
    'light-sand': '#FCF8F3',
    sand: '#FAF1E3',
    'dark-sand': '#F7E9D2',
    'sand-hover': '#F2E0C3',
    cappuchino: '#EBD3AE',
    anthrazit: 'rgba(78,78,78,0.95)',
    'anthrazit-solid': '#565656',
    'anthrazit-hover': '#404040',
    'dark-gray': 'rgba(112,112,112,1)',
    'dark-gray-68': 'rgba(112,112,112,0.68)',
    'dark-gray-50': 'rgba(112,112,112,0.50)',
    'dark-gray-50-solid': '#B6B6B6',
    gray: '#DEDEDE',
    'light-gray': '#F2F2F2',
    'very-light-gray': '#F8F8F8',
    white: '#FFFFFF',
    'red-hover': '#D01018',
    green: '#3D8608',
    'success-green': '#DCF7D2',
};

// Line heights of the KTBE typography. Used by the font sizes below and exposed as `leading-ktbe-*` utilities.
const lineHeights = {
    'ktbe-extra-small': '1.125rem',
    'ktbe-very-small': '1.0625rem',
    'ktbe-small': '1.125rem',
    'ktbe-logo-caption': '1.0625rem',
    'ktbe-base': '1.625rem',
    'ktbe-intro-text': '1.75rem',
    'ktbe-h6': '1.3125rem',
    'ktbe-h5': '1.5625rem',
    'ktbe-h4': '1.75rem',
    'ktbe-h3': '2rem',
    'ktbe-large': '2.25rem',
    'ktbe-h2': '2.25rem',
    'ktbe-h1': '3.875rem',
    'ktbe-very-large': '4.625rem',
};

// Font sizes of the KTBE typography, exposed as `text-*` utilities together with the matching line height.
const fontSizes = {
    'extra-small': '0.75rem',
    'very-small': '0.8125rem',
    small: '0.875rem',
    'logo-caption': '1rem',
    base: '1rem',
    'intro-text': '1.125rem',
    h6: '1.125rem',
    h5: '1.3125rem',
    h4: '1.5rem',
    h3: '1.625rem',
    large: '1.75rem',
    h2: '1.875rem',
    h1: '3.375rem',
    'very-large': '4.0625rem',
};

// Font weights of the KTBE typography, exposed as `font-*` utilities.
const fontWeights = {
    thin: '100',
    light: '300',
    normal: '400',
    medium: '500',
    bold: '700',
};

// Breakpoints of the KTBE layout, exposed as `xs:`, `sm:`, ... variants.
const screens = {
    xs: '375px',
    sm: '600px',
    md: '900px',
    lg: '1180px',
    xl: '1480px',
};

const contentGlob = (glob) => path.join(__dirname, glob).replace(/\\/g, '/');

module.exports = {
    // Sources of the library: the sources in this repository and the compiled bundles in the published package.
    // The paths are absolute, because Tailwind resolves relative paths of a preset against the configuration that uses it
    // (e.g. an application's tailwind.config.js loaded with `@config`), not against this file.
    // With forward slashes: Tailwind 4.1.0 – 4.3.0 does not find Windows paths with backslashes in monorepo layouts.
    content: [contentGlob('src/**/*.{html,ts}'), contentGlob('fesm2022/**/*.mjs')],
    theme: {
        colors,
        // The values are defined as constants above and referenced directly: inside this preset (function-valued theme sections
        // and plugins), Tailwind 4 resolves `theme(...)` of the keys that it defines itself (colors, fontSize, fontWeight,
        // lineHeight, screens, ...) against its default theme instead of the values of this preset. Custom keys such as
        // `tooltipArrows` (used by the tooltip arrow plugin) resolve to the values of this preset.
        fontSize: {
            'extra-small': [fontSizes['extra-small'], { lineHeight: lineHeights['ktbe-extra-small'] }],
            'very-small': [fontSizes['very-small'], { lineHeight: lineHeights['ktbe-very-small'] }],
            small: [fontSizes.small, { lineHeight: lineHeights['ktbe-small'] }],
            'logo-caption': [fontSizes['logo-caption'], { lineHeight: lineHeights['ktbe-logo-caption'] }],
            base: [fontSizes.base, { lineHeight: lineHeights['ktbe-base'] }],
            'intro-text': [fontSizes['intro-text'], { lineHeight: lineHeights['ktbe-intro-text'] }],
            h6: [fontSizes.h6, { lineHeight: lineHeights['ktbe-h6'] }],
            h5: [fontSizes.h5, { lineHeight: lineHeights['ktbe-h5'] }],
            h4: [fontSizes.h4, { lineHeight: lineHeights['ktbe-h4'] }],
            h3: [fontSizes.h3, { lineHeight: lineHeights['ktbe-h3'] }],
            large: [fontSizes.large, { lineHeight: lineHeights['ktbe-large'] }],
            h2: [fontSizes.h2, { lineHeight: lineHeights['ktbe-h2'] }],
            h1: [fontSizes.h1, { lineHeight: lineHeights['ktbe-h1'] }],
            'very-large': [fontSizes['very-large'], { lineHeight: lineHeights['ktbe-very-large'] }],
        },
        fontWeight: fontWeights,
        screens,
        extend: {
            fontFamily: {
                // Fallbacks of Tailwind 3 (12.x). Tailwind 4.3 changed its default stack, so glyphs missing in Roboto
                // (e.g. the arrow U+2192) would come from another font.
                sans: [
                    'Roboto',
                    'ui-sans-serif',
                    'system-ui',
                    'sans-serif',
                    '"Apple Color Emoji"',
                    '"Segoe UI Emoji"',
                    '"Segoe UI Symbol"',
                    '"Noto Color Emoji"',
                ],
            },
            lineHeight: lineHeights,
            spacing: {
                'ktbe-4.5': '1.125rem',
                'ktbe-5.5': '1.375rem',
                'ktbe-7.5': '1.875rem',
                'ktbe-15': '3.75rem',
            },
            borderWidth: {
                'ktbe-6': '6px',
            },
            boxShadow: {
                sidepane: 'rgba(0, 0, 0, 0.16) 0px 3px 6px',
                stickyHeader: '0 6px 24px -20px rgba(0, 0, 0, 0.5)',
            },
            keyframes: {
                pop: {
                    '50%': { transform: 'scale(1.25)' },
                },
            },
            animation: {
                pop: 'pop 0.7s linear 1',
            },
            scrollbarGutter: {
                stable: 'stable',
                'stable-both': 'stable both-edges',
            },
        },
        tooltipArrows: (() => {
            const common = {
                borderColor: colors.gray,
                borderWidth: 1,
                backgroundColor: colors.white,
                size: 10,
            };
            return {
                arrowtip: {
                    ...common,
                    offset: 10,
                },
                'arrowtip-start': {
                    ...common,
                    offset: 10,
                },
                'arrowtip-center': {
                    ...common,
                    offset: `calc(50% - 5px)`,
                },
                'arrowtip-end': {
                    ...common,
                    offset: `calc(100% - 10px)`,
                },
            };
        })(),
    },
    plugins: [
        tooltipArrowPlugin(),
        scalePlugin(),
        plugin(function ({ addBase, addComponents, addUtilities }) {
            addBase({
                h1: headingStylingRules().h1,
                h2: headingStylingRules().h2,
                h3: headingStylingRules().h3,
                h4: headingStylingRules().h4,
                h5: headingStylingRules().h5,
                h6: headingStylingRules().h6,
                p: {
                    fontSize: fontSizes.base,
                    lineHeight: lineHeights['ktbe-base'],
                    fontWeight: fontWeights.light,
                },
                small: {
                    fontSize: fontSizes.small,
                    lineHeight: lineHeights['ktbe-small'],
                    fontWeight: fontWeights.normal,
                },
                a: {
                    fontSize: fontSizes.base,
                    lineHeight: lineHeights['ktbe-base'],
                    fontWeight: fontWeights.light,
                    textDecoration: 'underline',
                },
                'a:hover': {
                    color: colors.red,
                    cursor: 'pointer',
                },
                ul: {
                    listStyleType: 'square',
                    lineHeight: lineHeights['ktbe-base'],
                    margin: '2.25rem 0 2.25rem 1.25rem',
                    fontWeight: fontWeights.light,
                },
                li: {
                    margin: '0 0 0 0.75rem',
                },
                'li::marker': {
                    color: colors.red,
                },
                /* <ul> elements are sometimes used for non-list components e.g. navigation or menu.
                    Make sure those components have the class 'list-none' set, so that the default styles of <ul> elements are not applied */
                'ul.list-none, ul.list-none>li': {
                    margin: '0',
                },
                // Tailwind 4 no longer sets `cursor: pointer` on buttons. Keep the Tailwind 3 behaviour for KTBE.
                'button:not(:disabled), [role="button"]:not(:disabled)': {
                    cursor: 'pointer',
                },
                // Tailwind 4's preflight resets the padding of all elements, Tailwind 3 kept the browser default of
                // table cells. Keep the Tailwind 3 behaviour, the tables of KTBE are laid out with it.
                'td, th': {
                    padding: '1px',
                },
                // The display of the attribute directives is a base rule on their marker class, not a display utility, so that
                // utilities like `hidden` on the element override it (Tailwind 4 sorts `hidden` before `inline-flex`, `inline-block`
                // and `table-cell`). A marker class and not the attribute, so that it also applies when a directive is used as a
                // host directive (Angular does not add the attribute then).
                '.puibe-button, .puibe-calendar-toolbar-item': {
                    display: 'inline-flex',
                },
                '.puibe-footer-menu-item, .puibe-header-language-menu-item, .puibe-header-main-menu-item, .puibe-header-service-menu-item':
                    {
                        display: 'inline-block',
                    },
                '.puibe-table-cell': {
                    display: 'table-cell',
                },
                body: {
                    // Provide a global default fill value for svg based icons, using the inherited text `color`.
                    // Has to be globally so that it can still be overridden using the `fill` css property
                    fill: 'currentColor',
                },
            });
            addComponents({
                '.h1': headingStylingRules().h1,
                '.h2': headingStylingRules().h2,
                '.h3': headingStylingRules().h3,
                '.h4': headingStylingRules().h4,
                '.h5': headingStylingRules().h5,
                '.h6': headingStylingRules().h6,
                '.scrollbar-thin': {
                    // Tailwind 4 has its own `scrollbar-thin` utility (`scrollbar-width: thin`), and as soon as `scrollbar-width` is set,
                    // Chromium ignores the `::-webkit-scrollbar` styles. Reset it, so the KTBE scrollbar is shown as with Tailwind 3.
                    scrollbarWidth: 'auto !important',
                },
            });
            // Base rules keep their flat selectors (Tailwind 4 nests the pseudo-element rules of a component, `&::-webkit-scrollbar`,
            // which critical CSS inlining of production builds cannot read). They only apply to the plain `scrollbar-thin` class.
            addBase(scrollbarThinPseudoElementRules('.scrollbar-thin'));
            addUtilities({
                '.scrollbar-gutter-stable': {
                    'scrollbar-gutter': 'stable',
                },
                '.scrollbar-gutter-stable-both': {
                    'scrollbar-gutter': 'stable both-edges',
                },
            });
        }),
    ],
};

const headingStylingRules = () => {
    return {
        h1: {
            fontSize: fontSizes.h1,
            lineHeight: lineHeights['ktbe-h1'],
            fontWeight: fontWeights.thin,
            margin: `0 0 2.75rem 0`,

            [`@media (max-width: ${screens.md})`]: {
                fontSize: '3rem',
                lineHeight: '3.5rem',
                margin: `0 0 1.75rem 0`,
            },

            [`@media (max-width: ${screens.sm})`]: {
                fontSize: '2rem',
                lineHeight: '2.375rem',
                margin: `2.75rem 0 1.5rem 0`,
                fontWeight: fontWeights.light,
            },
        },
        h2: {
            fontSize: fontSizes.h2,
            lineHeight: lineHeights['ktbe-h2'],
            fontWeight: fontWeights.light,
            margin: `0 0 0.75rem 0`,

            [`@media (max-width: ${screens.md})`]: {
                fontSize: '1.5rem',
                lineHeight: '1.8125rem',
                margin: `0 0 0.5rem 0`,
            },

            [`@media (max-width: ${screens.sm})`]: {
                fontSize: '1.3125rem',
                lineHeight: '1.625rem',
                margin: `0 0 0.75rem 0`,
            },
        },
        h3: {
            fontSize: fontSizes.h3,
            lineHeight: lineHeights['ktbe-h3'],
            fontWeight: fontWeights.light,
            fontStyle: 'italic',
            margin: `0 0 0.75rem 0`,

            [`@media (max-width: ${screens.md})`]: {
                fontSize: '1.5rem',
                lineHeight: '1.8125rem',
                margin: `0 0 0.5rem 0`,
            },

            [`@media (max-width: ${screens.sm})`]: {
                fontSize: '1.3125rem',
                lineHeight: '1.625rem',
                margin: `0 0 0.75rem 0`,
            },
        },
        h4: {
            fontSize: fontSizes.h4,
            lineHeight: lineHeights['ktbe-h4'],
            fontWeight: fontWeights.light,
            margin: `0 0 0.75rem 0`,

            [`@media (max-width: ${screens.sm})`]: {
                fontSize: '1.3125rem',
                lineHeight: '1.625rem',
            },
        },
        h5: {
            fontSize: fontSizes.h5,
            lineHeight: lineHeights['ktbe-h5'],
            fontWeight: fontWeights.light,
            fontStyle: 'italic',
            [`@media (max-width: ${screens.sm})`]: {
                fontSize: '1.125rem',
                lineHeight: '1.3125rem',
            },
        },
        h6: {
            fontSize: fontSizes.h6,
            lineHeight: lineHeights['ktbe-h6'],
            fontWeight: fontWeights.light,
        },
    };
};

const scrollbarThinPseudoElementRules = (selector) => {
    return {
        [`${selector}::-webkit-scrollbar`]: {
            width: '.8rem',
            cursor: 'default',
        },
        [`${selector}::-webkit-scrollbar-track`]: {
            background: colors['light-gray'],
        },
        [`${selector}::-webkit-scrollbar-thumb`]: {
            background: colors['dark-gray-68'],
            transition: 'all 1s ease-in-out',
            border: '1px solid',
            borderWidth: '2px',
            borderLeftWidth: '0px',
            borderRadius: '2px',
            backgroundClip: 'padding-box',
            borderColor: 'transparent',
            clipPath: 'circle(40%)',
        },
        [`${selector}::-webkit-scrollbar-thumb:hover`]: {
            background: colors['dark-gray'],
            backgroundClip: 'padding-box',
        },
    };
};

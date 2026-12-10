'use strict';

const stylelint = require('stylelint');

const HEX_OR_FUNC_COLOR_RE = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|hwb|lab|lch)\s*\(/i;

const NAMED_COLORS = new Set([
    'aliceblue',
    'antiquewhite',
    'aqua',
    'aquamarine',
    'azure',
    'beige',
    'bisque',
    'black',
    'blanchedalmond',
    'blue',
    'blueviolet',
    'brown',
    'burlywood',
    'cadetblue',
    'chartreuse',
    'chocolate',
    'coral',
    'cornflowerblue',
    'cornsilk',
    'crimson',
    'cyan',
    'darkblue',
    'darkcyan',
    'darkgoldenrod',
    'darkgray',
    'darkgreen',
    'darkgrey',
    'darkkhaki',
    'darkmagenta',
    'darkolivegreen',
    'darkorange',
    'darkorchid',
    'darkred',
    'darksalmon',
    'darkseagreen',
    'darkslateblue',
    'darkslategray',
    'darkslategrey',
    'darkturquoise',
    'darkviolet',
    'deeppink',
    'deepskyblue',
    'dimgray',
    'dimgrey',
    'dodgerblue',
    'firebrick',
    'floralwhite',
    'forestgreen',
    'fuchsia',
    'gainsboro',
    'ghostwhite',
    'gold',
    'goldenrod',
    'gray',
    'green',
    'greenyellow',
    'grey',
    'honeydew',
    'hotpink',
    'indianred',
    'indigo',
    'ivory',
    'khaki',
    'lavender',
    'lavenderblush',
    'lawngreen',
    'lemonchiffon',
    'lightblue',
    'lightcoral',
    'lightcyan',
    'lightgoldenrodyellow',
    'lightgray',
    'lightgreen',
    'lightgrey',
    'lightpink',
    'lightsalmon',
    'lightseagreen',
    'lightskyblue',
    'lightslategray',
    'lightslategrey',
    'lightsteelblue',
    'lightyellow',
    'lime',
    'limegreen',
    'linen',
    'magenta',
    'maroon',
    'mediumaquamarine',
    'mediumblue',
    'mediumorchid',
    'mediumpurple',
    'mediumseagreen',
    'mediumslateblue',
    'mediumspringgreen',
    'mediumturquoise',
    'mediumvioletred',
    'midnightblue',
    'mintcream',
    'mistyrose',
    'moccasin',
    'navajowhite',
    'navy',
    'oldlace',
    'olive',
    'olivedrab',
    'orange',
    'orangered',
    'orchid',
    'palegoldenrod',
    'palegreen',
    'paleturquoise',
    'palevioletred',
    'papayawhip',
    'peachpuff',
    'peru',
    'pink',
    'plum',
    'powderblue',
    'purple',
    'rebeccapurple',
    'red',
    'rosybrown',
    'royalblue',
    'saddlebrown',
    'salmon',
    'sandybrown',
    'seagreen',
    'seashell',
    'sienna',
    'silver',
    'skyblue',
    'slateblue',
    'slategray',
    'slategrey',
    'snow',
    'springgreen',
    'steelblue',
    'tan',
    'teal',
    'thistle',
    'tomato',
    'turquoise',
    'violet',
    'wheat',
    'white',
    'whitesmoke',
    'yellow',
    'yellowgreen',
]);

const COLOR_PROPS_RE =
    /^(?:color|background(?:-color)?|border(?:-(?:top|right|bottom|left))?-color|outline-color|fill|stroke|caret-color|text-decoration-color|box-shadow)$/;

const TOKEN_LENGTH_OR_TIME_PROPS = new Set([
    'z-index',
    'border-radius',
    'border-top-left-radius',
    'border-top-right-radius',
    'border-bottom-left-radius',
    'border-bottom-right-radius',
    'box-shadow',
    'margin',
    'margin-top',
    'margin-right',
    'margin-bottom',
    'margin-left',
    'margin-inline',
    'margin-block',
    'padding',
    'padding-top',
    'padding-right',
    'padding-bottom',
    'padding-left',
    'padding-inline',
    'padding-block',
    'gap',
    'row-gap',
    'column-gap',
    'width',
    'height',
    'min-width',
    'max-width',
    'min-height',
    'max-height',
    'top',
    'right',
    'bottom',
    'left',
    'inset',
    'transition',
    'transition-duration',
    'animation',
    'animation-duration',
    'font-size',
    'line-height',
    'grid-template-columns',
    'grid-template-rows',
]);

const NON_ZERO_LENGTH_OR_TIME_RE = /(?<![\w-])(?:[1-9]\d*(?:\.\d+)?|0\.\d+)(?:px|rem|em|ms|s)\b/i;
const RAW_ZINDEX_RE = /^-?[1-9]\d*$/;
const KEBAB_TOKEN_RE = /^--[a-z][a-z0-9]*(?:-[a-z0-9]+)*(?:--[a-z0-9-]+)?$/;

function getFileName(root) {
    return (root.source?.input?.file || '').replace(/\\/g, '/');
}

function isThemeFile(filename) {
    return /\/theme(?:-[a-z0-9-]+)?\.css$/.test(filename);
}

function isDefaultThemeFile(filename) {
    return /\/theme\.css$/.test(filename);
}

function isComponentCssFile(filename) {
    return /\/src\/lib\/.+\.css$/.test(filename);
}

function isEntryCssFile(filename) {
    return /\/(?:tailwind|styles)\.css$/.test(filename);
}

function isInsideAtRule(node, predicate) {
    let parent = node.parent;
    while (parent && parent.type !== 'root') {
        if (parent.type === 'atrule' && predicate(parent)) {
            return true;
        }
        parent = parent.parent;
    }
    return false;
}

const noRawColors = stylelint.createPlugin('pui/no-raw-colors', (enabled) => {
    const messages = stylelint.utils.ruleMessages('pui/no-raw-colors', {
        rejected: (val) => `Raw color "${val}" is only allowed in --primitive-* declarations inside theme files.`,
    });

    return (root, result) => {
        if (!enabled) return;
        const filename = getFileName(root);
        const themeFile = isThemeFile(filename);

        root.walkDecls((decl) => {
            if (themeFile && decl.prop.startsWith('--primitive-')) return;

            const valueWithoutVars = decl.value.replace(/var\([^)]+\)/g, '');
            const hexOrFunc = valueWithoutVars.match(HEX_OR_FUNC_COLOR_RE);
            if (hexOrFunc) {
                stylelint.utils.report({
                    result,
                    ruleName: 'pui/no-raw-colors',
                    node: decl,
                    message: messages.rejected(hexOrFunc[0]),
                });
                return;
            }

            if (COLOR_PROPS_RE.test(decl.prop) || decl.prop.startsWith('--')) {
                const tokens = valueWithoutVars.toLowerCase().match(/[a-z]+/g) || [];
                for (const token of tokens) {
                    if (NAMED_COLORS.has(token)) {
                        stylelint.utils.report({
                            result,
                            ruleName: 'pui/no-raw-colors',
                            node: decl,
                            message: messages.rejected(token),
                        });
                        return;
                    }
                }
            }
        });
    };
});

const noMagicNumbers = stylelint.createPlugin('pui/no-magic-numbers', (enabled) => {
    const messages = stylelint.utils.ruleMessages('pui/no-magic-numbers', {
        rejected: (prop, val) =>
            `Raw magic number "${val}" on "${prop}" is forbidden. Reference a design token instead.`,
    });

    return (root, result) => {
        if (!enabled) return;
        const filename = getFileName(root);
        if (isThemeFile(filename)) return;

        root.walkDecls((decl) => {
            if (decl.prop.startsWith('--')) return;
            if (!TOKEN_LENGTH_OR_TIME_PROPS.has(decl.prop)) return;
            if (isInsideAtRule(decl, (at) => at.name === 'keyframes')) return;

            const valueWithoutVars = decl.value.replace(/var\([^)]+\)/g, '');

            if (decl.prop === 'z-index') {
                if (RAW_ZINDEX_RE.test(valueWithoutVars.trim())) {
                    stylelint.utils.report({
                        result,
                        ruleName: 'pui/no-magic-numbers',
                        node: decl,
                        message: messages.rejected(decl.prop, decl.value),
                    });
                }
                return;
            }

            const match = valueWithoutVars.match(NON_ZERO_LENGTH_OR_TIME_RE);
            if (match) {
                stylelint.utils.report({
                    result,
                    ruleName: 'pui/no-magic-numbers',
                    node: decl,
                    message: messages.rejected(decl.prop, match[0]),
                });
            }
        });
    };
});

const componentStylesInLayer = stylelint.createPlugin('pui/component-styles-in-layer', (enabled) => {
    const messages = stylelint.utils.ruleMessages('pui/component-styles-in-layer', {
        unlayered: (sel) => `Style rule "${sel}" must be placed inside @layer components or @layer base.`,
        componentFileOnlyComponentsLayer: (sel) =>
            `Component stylesheet rule "${sel}" must be wrapped strictly inside @layer components.`,
        utilitiesLayer: () => 'Do not author library component styles inside @layer utilities; use @layer components.',
    });

    return (root, result) => {
        if (!enabled) return;
        const filename = getFileName(root);
        if (isThemeFile(filename) || isEntryCssFile(filename)) return;

        const componentFile = isComponentCssFile(filename);

        root.walkAtRules('layer', (atRule) => {
            const name = atRule.params.trim();
            if (atRule.nodes && atRule.nodes.length > 0) {
                if (name === 'utilities') {
                    stylelint.utils.report({
                        result,
                        ruleName: 'pui/component-styles-in-layer',
                        node: atRule,
                        message: messages.utilitiesLayer(),
                    });
                } else if (componentFile && name !== 'components') {
                    stylelint.utils.report({
                        result,
                        ruleName: 'pui/component-styles-in-layer',
                        node: atRule,
                        message: messages.componentFileOnlyComponentsLayer(`@layer ${name}`),
                    });
                }
            }
        });

        root.walkRules((rule) => {
            if (componentFile) {
                if (isInsideAtRule(rule, (at) => at.name === 'layer' && at.params.trim() === 'components')) {
                    return;
                }
                if (rule.parent && rule.parent.type === 'rule') return;
                stylelint.utils.report({
                    result,
                    ruleName: 'pui/component-styles-in-layer',
                    node: rule,
                    message: messages.componentFileOnlyComponentsLayer(rule.selector),
                });
                return;
            }

            // Shared base.css: allow @layer base, @layer components, @utility, and @keyframes
            if (
                isInsideAtRule(
                    rule,
                    (at) =>
                        at.name === 'keyframes' ||
                        at.name === 'utility' ||
                        (at.name === 'layer' && (at.params.trim() === 'components' || at.params.trim() === 'base')),
                )
            ) {
                return;
            }
            if (rule.parent && rule.parent.type === 'rule') return;

            stylelint.utils.report({
                result,
                ruleName: 'pui/component-styles-in-layer',
                node: rule,
                message: messages.unlayered(rule.selector),
            });
        });
    };
});

/**
 * Enforces that entry stylesheets (`tailwind.css`, `styles.css`) contain only `@import`, `@source`, or `@theme`
 * directives and never author component selectors or rules directly.
 */
const noComponentStylesInEntry = stylelint.createPlugin('pui/no-component-styles-in-entry', (enabled) => {
    const messages = stylelint.utils.ruleMessages('pui/no-component-styles-in-entry', {
        rejected: (sel) =>
            `Entry stylesheet must not declare style rule "${sel}". Put component styles in colocated src/lib/<group>/*.css files or shared base rules in src/base.css.`,
    });

    return (root, result) => {
        if (!enabled) return;
        if (!isEntryCssFile(getFileName(root))) return;

        root.walkRules((rule) => {
            if (rule.parent && rule.parent.type === 'rule') return;
            stylelint.utils.report({
                result,
                ruleName: 'pui/no-component-styles-in-entry',
                node: rule,
                message: messages.rejected(rule.selector),
            });
        });
    };
});

/**
 * Enforces that theme files (`theme.css`, `theme-*.css`) declare CSS custom properties only
 * (no regular CSS properties or component rules). Allowed besides tokens: `color-scheme` (it belongs to the
 * light/dark switch) and the frames of `@keyframes` referenced by `--animate-*` tokens.
 */
const themeCustomPropertiesOnly = stylelint.createPlugin('pui/theme-custom-properties-only', (enabled) => {
    const messages = stylelint.utils.ruleMessages('pui/theme-custom-properties-only', {
        rejected: (prop) => `Theme files may only declare custom properties (--*), found "${prop}".`,
    });

    return (root, result) => {
        if (!enabled) return;
        if (!isThemeFile(getFileName(root))) return;

        root.walkDecls((decl) => {
            if (decl.prop === 'color-scheme') return;
            if (isInsideAtRule(decl, (at) => at.name === 'keyframes')) return;
            if (!decl.prop.startsWith('--')) {
                stylelint.utils.report({
                    result,
                    ruleName: 'pui/theme-custom-properties-only',
                    node: decl,
                    message: messages.rejected(decl.prop),
                });
            }
        });
    };
});

const tokenNaming = stylelint.createPlugin('pui/token-naming', (enabled) => {
    const messages = stylelint.utils.ruleMessages('pui/token-naming', {
        invalidName: (name) => `Custom property "${name}" must follow kebab-case role-first naming.`,
        duplicate: (name) => `Duplicate custom property "${name}" in the same block.`,
        missingBasePair: (fg, base) =>
            `Foreground token "${fg}" is missing its paired base token "${base}" in the same theme block.`,
        primitiveInTheme: (name) => `Do not expose primitive token "${name}" inside @theme.`,
    });

    return (root, result) => {
        if (!enabled) return;
        const filename = getFileName(root);

        root.walkDecls(/^--/, (decl) => {
            if (!KEBAB_TOKEN_RE.test(decl.prop)) {
                stylelint.utils.report({
                    result,
                    ruleName: 'pui/token-naming',
                    node: decl,
                    message: messages.invalidName(decl.prop),
                });
            }

            if (isInsideAtRule(decl, (at) => at.name === 'theme')) {
                const prim = decl.value.match(/--primitive-[\w-]+/) || decl.prop.match(/--primitive-[\w-]+/);
                if (prim) {
                    stylelint.utils.report({
                        result,
                        ruleName: 'pui/token-naming',
                        node: decl,
                        message: messages.primitiveInTheme(prim[0]),
                    });
                }
            }
        });

        const checkContainer = (container, checkPairs) => {
            const seen = new Set();
            const declared = new Map();
            container.each((child) => {
                if (child.type !== 'decl' || !child.prop.startsWith('--')) return;
                if (seen.has(child.prop)) {
                    stylelint.utils.report({
                        result,
                        ruleName: 'pui/token-naming',
                        node: child,
                        message: messages.duplicate(child.prop),
                    });
                }
                seen.add(child.prop);
                declared.set(child.prop, child);
            });

            if (checkPairs) {
                for (const [prop, decl] of declared.entries()) {
                    if (prop === '--foreground' || prop === '--color-foreground') continue;
                    if (prop.endsWith('-foreground')) {
                        const base = prop.slice(0, -'-foreground'.length);
                        if (!declared.has(base)) {
                            stylelint.utils.report({
                                result,
                                ruleName: 'pui/token-naming',
                                node: decl,
                                message: messages.missingBasePair(prop, base),
                            });
                        }
                    }
                }
            }
        };

        root.walkRules((rule) => {
            // Base theme.css must declare complete X / X-foreground pairs; override themes inherit base pairs.
            const checkPairs = isDefaultThemeFile(filename) && /:root|\.dark|data-theme/.test(rule.selector);
            checkContainer(rule, checkPairs);
        });
        root.walkAtRules('theme', (atRule) => {
            checkContainer(atRule, true);
        });
    };
});

module.exports = [
    noRawColors,
    noMagicNumbers,
    componentStylesInLayer,
    noComponentStylesInEntry,
    themeCustomPropertiesOnly,
    tokenNaming,
];

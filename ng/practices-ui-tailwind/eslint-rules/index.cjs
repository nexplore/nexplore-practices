'use strict';

const PUI_HOST_CLASS_PATTERN = /^pui-[a-z0-9-]+$/;

const TW3_OPACITY_RE = /\b(?:bg|text|border|divide|placeholder|ring)-opacity-\d+\b/;
const RAW_COLOR_UTILITY_RE =
    /\b(?:bg|text|border|border-[trblxy]|fill|stroke|outline|ring|decoration|placeholder|divide|shadow)-(?:white|black|slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)(?:-\d{2,3})?(?![\w-])/;
const RAW_COLOR_LITERAL_RE = /#[0-9a-fA-F]{3,8}\b|\brgba?\([^)]+\)|\bhsla?\([^)]+\)/;
const PRIMITIVE_TOKEN_RE = /--primitive-[\w-]+/;
const ARBITRARY_TW_VALUE_RE =
    /(?:^|[\s'"`])!?-?(?:(?:[a-z0-9-]+:)*)(?:m[trblxy]?|p[trblxy]?|w|min-w|max-w|h|min-h|max-h|top|right|bottom|left|inset|gap|gap-[xy]|z|bg|text|border|fill|stroke|outline|ring|shadow|rounded|duration|ease|translate-[xy]|grid-cols|grid-rows)-\[[^\]]+\]/;

function getPropertyKeyName(prop) {
    if (!prop || prop.type !== 'Property') return null;
    if (prop.key.type === 'Identifier' && !prop.computed) return prop.key.name;
    if (prop.key.type === 'Literal') return String(prop.key.value);
    return null;
}

function getStaticStringValue(node) {
    if (!node) return null;
    if (node.type === 'Literal' && typeof node.value === 'string') return node.value;
    if (node.type === 'TemplateLiteral' && node.expressions.length === 0 && node.quasis.length === 1) {
        return node.quasis[0].value.cooked ?? node.quasis[0].value.raw;
    }
    return null;
}

function checkRawValueString(context, node, text, options = {}) {
    if (!text) return;
    if (TW3_OPACITY_RE.test(text)) {
        const match = text.match(TW3_OPACITY_RE);
        context.report({
            node,
            message: `Tailwind 3 opacity utility "${match[0]}" is forbidden. Use Tailwind 4 color/opacity syntax instead.`,
        });
    }
    if (PRIMITIVE_TOKEN_RE.test(text)) {
        const match = text.match(PRIMITIVE_TOKEN_RE);
        context.report({
            node,
            message: `Primitive token "${match[0]}" cannot be referenced directly in components. Use a semantic or component token instead.`,
        });
    }
    if (!options.skipColorAndArbitrary) {
        const rawUtil = text.match(RAW_COLOR_UTILITY_RE);
        if (rawUtil) {
            context.report({
                node,
                message: `Raw palette color utility "${rawUtil[0]}" is forbidden. Use semantic or component tokens.`,
            });
        }
        const rawLit = text.match(RAW_COLOR_LITERAL_RE);
        if (rawLit) {
            context.report({
                node,
                message: `Raw color literal "${rawLit[0]}" is forbidden. Use semantic or component tokens.`,
            });
        }
        const arb = text.match(ARBITRARY_TW_VALUE_RE);
        if (arb) {
            context.report({
                node,
                message: `Arbitrary Tailwind value "${arb[0].trim()}" is forbidden. Define a semantic or component token instead.`,
            });
        }
    }
}

/**
 * Enforces host styling conventions on Angular @Component and @Directive decorators:
 * - No '[class]' or '[class.*]' host bindings (use data-* / aria-* attributes styled in @layer components).
 * - Static host `class` must be a single `pui-<name>` class (no raw Tailwind utilities).
 * - Every @Component in src/lib/ (outside icons inheriting PuiIconDirectiveBase) must declare a static `pui-*` host class.
 */
const hostClassConventionRule = {
    meta: {
        type: 'problem',
        docs: {
            description: 'Enforce single static pui-* host class and disallow [class] / utility host bindings',
        },
        schema: [
            {
                type: 'object',
                properties: {
                    requireComponentHostClass: { type: 'boolean' },
                },
                additionalProperties: false,
            },
        ],
    },
    create(context) {
        const requireComponentHostClass = context.options[0]?.requireComponentHostClass ?? true;
        const filename = (context.filename || context.getFilename()).replace(/\\/g, '/');
        const isIconFile = filename.includes('/src/lib/icons/');

        return {
            Decorator(decorator) {
                const expr = decorator.expression;
                if (!expr || expr.type !== 'CallExpression' || expr.callee.type !== 'Identifier') return;
                const decoratorName = expr.callee.name;
                if (decoratorName !== 'Component' && decoratorName !== 'Directive') return;

                const metaObj = expr.arguments[0];
                if (!metaObj || metaObj.type !== 'ObjectExpression') return;

                const hostProp = metaObj.properties.find((p) => getPropertyKeyName(p) === 'host');
                let hasValidHostClass = false;

                if (hostProp && hostProp.value.type === 'ObjectExpression') {
                    for (const entry of hostProp.value.properties) {
                        const key = getPropertyKeyName(entry);
                        if (!key) continue;

                        if (key === '[class]') {
                            context.report({
                                node: entry,
                                message:
                                    "Host '[class]' binding is forbidden because it conflicts with consumer classes. Use a single static 'pui-*' host class and data-*/aria-* attributes styled in @layer components.",
                            });
                        } else if (key.startsWith('[class.')) {
                            context.report({
                                node: entry,
                                message: `Host '${key}' binding is forbidden. Expose a data-* or aria-* host attribute and style it in @layer components instead.`,
                            });
                        } else if (key === 'class') {
                            const staticVal = getStaticStringValue(entry.value);
                            if (staticVal === null || !PUI_HOST_CLASS_PATTERN.test(staticVal)) {
                                context.report({
                                    node: entry,
                                    message: `Host 'class' must be a single static 'pui-<name>' class (found ${
                                        staticVal === null ? 'a non-literal expression' : `"${staticVal}"`
                                    }). Move Tailwind utilities into @layer components in the component's stylesheet (src/lib/<component>/<component>.css).`,
                                });
                            } else {
                                hasValidHostClass = true;
                            }
                        }
                    }
                }

                if (requireComponentHostClass && decoratorName === 'Component' && !isIconFile && !hasValidHostClass) {
                    context.report({
                        node: decorator,
                        message:
                            "Every library @Component must declare a single static host class (host: { class: 'pui-<name>' }).",
                    });
                }
            },
        };
    },
};

/**
 * Enforces token-only styling in Angular templates and component TS files:
 * - No Tailwind 3 `*-opacity-*` utilities
 * - No raw palette colors (`bg-red-500`, `text-gray-*`, `#fff`, `rgb(...)`)
 * - No direct `--primitive-*` references
 * - No arbitrary Tailwind bracket values (`w-[12px]`, `bg-[#fff]`)
 */
const noTailwindRawValuesRule = {
    meta: {
        type: 'problem',
        docs: {
            description:
                'Disallow raw colors, primitive tokens, Tailwind 3 opacity utilities, and arbitrary Tailwind values',
        },
        schema: [],
    },
    create(context) {
        const filename = (context.filename || context.getFilename()).replace(/\\/g, '/');

        // Angular HTML template AST
        if (filename.endsWith('.html')) {
            return {
                TextAttribute(node) {
                    if (node.name === 'class' || node.name === 'style') {
                        checkRawValueString(context, node, node.value);
                    }
                },
                BoundAttribute(node) {
                    if (node.name === 'class' || node.name.startsWith('class.') || node.name === 'style') {
                        const start = node.sourceSpan?.start?.offset;
                        const end = node.sourceSpan?.end?.offset;
                        const source =
                            typeof start === 'number' && typeof end === 'number'
                                ? context.sourceCode.text.slice(start, end)
                                : String(node.value?.source ?? '');
                        checkRawValueString(context, node, source);
                    }
                },
            };
        }

        // TypeScript AST (runtime component/directive files)
        return {
            Literal(node) {
                if (typeof node.value === 'string') {
                    checkRawValueString(context, node, node.value);
                }
            },
            TemplateElement(node) {
                const text = node.value?.cooked ?? node.value?.raw ?? '';
                checkRawValueString(context, node, text);
            },
        };
    },
};

/**
 * Disallows `[class]` bindings on `pui-*` component hosts or elements carrying `pui*` directives in templates,
 * because `[class]` clobbers static/host classes instead of layering consumer utilities cleanly.
 */
const noHostClassBindingOverrideRule = {
    meta: {
        type: 'problem',
        docs: {
            description: 'Disallow [class] bindings on pui-* component or pui* directive hosts in templates',
        },
        schema: [],
    },
    create(context) {
        return {
            Element$1(el) {
                const isPuiElement = typeof el.name === 'string' && el.name.startsWith('pui-');
                const hasPuiDirective =
                    (el.attributes || []).some((a) => /^pui[A-Z]/.test(a.name)) ||
                    (el.inputs || []).some((i) => /^pui[A-Z]/.test(i.name));

                if (!isPuiElement && !hasPuiDirective) return;

                for (const input of el.inputs || []) {
                    if (input.name === 'class') {
                        context.report({
                            node: input,
                            message: `Avoid '[class]' on <${el.name}> because it overwrites library host classes. Use static utility classes or '[class.x]' instead.`,
                        });
                    }
                }
            },
        };
    },
};

const TABLE_HOSTS = new Set(['pui-table', 'pui-grid-table', 'pui-column', 'pui-column-group']);

/**
 * Inside `pui-table` / `pui-grid-table`, row-context templates use the microsyntax directives (`*puiCell`,
 * `*puiHeader`, `*puiFooter`, `*puiRowActions`, `*puiRowDetail`) instead of `<ng-template>` / `<ng-container>`.
 */
const tableTemplatesMicrosyntaxRule = {
    meta: {
        type: 'suggestion',
        docs: {
            description: 'Use *puiCell / *puiHeader / *puiFooter / *puiRowActions / *puiRowDetail inside tables',
        },
        schema: [],
    },
    create(context) {
        let depth = 0;
        const report = (node, tag) =>
            context.report({
                node,
                message: `Avoid <${tag}> inside a table. Put the template on the element itself: *puiCell="let item", *puiHeader, *puiFooter="let rows", *puiRowActions="let item" or *puiRowDetail="let item".`,
            });
        const enter = (el) => {
            if (TABLE_HOSTS.has(el.name)) depth++;
            else if (depth > 0 && el.name === 'ng-container') report(el, 'ng-container');
        };
        const exit = (el) => {
            if (TABLE_HOSTS.has(el.name)) depth--;
        };
        // The template parser names element nodes `Element` (older versions: `Element$1`)
        return {
            Element: enter,
            'Element:exit': exit,
            Element$1: enter,
            'Element$1:exit': exit,
            Template(node) {
                if (depth > 0 && node.tagName === 'ng-template') report(node, 'ng-template');
            },
        };
    },
};

module.exports = {
    rules: {
        'host-class-convention': hostClassConventionRule,
        'no-tailwind-raw-values': noTailwindRawValuesRule,
        'no-host-class-binding-override': noHostClassBindingOverrideRule,
        'table-templates-microsyntax': tableTemplatesMicrosyntaxRule,
    },
};

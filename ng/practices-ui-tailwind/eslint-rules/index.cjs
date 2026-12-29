'use strict';

const { toolAnnotations } = require('../agent/src/tool-annotations.ts');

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
        const checkElement = (el) => {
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
        };
        return {
            Element: checkElement,
            Element$1: checkElement,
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

const ICON_URL_RE = /data:image\/svg\+xml|url\(\s*['"]?[^)'"]*(?:\.svg|icons?\/)/i;
const INLINE_SVG_TAG_RE = /<\s*svg\b/i;

/**
 * Forbids inline `<svg>` elements and icon URLs / SVG data URIs in library component templates (both `.html` files
 * and inline `@Component({ template })` strings). Components must render icons via `<pui-icon name="..." />`.
 */
const noInlineSvgOrIconUrlRule = {
    meta: {
        type: 'problem',
        docs: {
            description: 'Disallow inline <svg> and icon URLs in library component templates; use <pui-icon>',
        },
        schema: [],
    },
    create(context) {
        const isTemplate = context.filename.endsWith('.html');

        if (isTemplate) {
            const checkElement = (el) => {
                if (typeof el.name === 'string' && el.name.toLowerCase() === 'svg') {
                    context.report({
                        node: el,
                        message:
                            'Inline <svg> is forbidden in library component templates. Render icons via <pui-icon name="..." /> instead.',
                    });
                }
                for (const attr of el.attributes || []) {
                    if (typeof attr.value === 'string' && ICON_URL_RE.test(attr.value)) {
                        context.report({
                            node: attr,
                            message:
                                'Icon URLs and SVG data URIs are forbidden in library templates. Register icons through provideIcons() and render via <pui-icon name="..." />.',
                        });
                    }
                }
                for (const input of el.inputs || []) {
                    const span = input.valueSpan || input.sourceSpan;
                    const text =
                        span && typeof span.start?.offset === 'number' && typeof span.end?.offset === 'number'
                            ? context.sourceCode.text.slice(span.start.offset, span.end.offset)
                            : '';
                    if (ICON_URL_RE.test(text)) {
                        context.report({
                            node: input,
                            message:
                                'Icon URLs and SVG data URIs are forbidden in library templates. Register icons through provideIcons() and render via <pui-icon name="..." />.',
                        });
                    }
                }
            };
            return {
                Element: checkElement,
                Element$1: checkElement,
            };
        }

        return {
            "Decorator[expression.callee.name='Component']"(decorator) {
                const arg = decorator.expression.arguments?.[0];
                if (!arg || arg.type !== 'ObjectExpression') return;
                for (const prop of arg.properties) {
                    if (prop.type !== 'Property') continue;
                    const keyName = prop.key.type === 'Identifier' ? prop.key.name : prop.key.value;
                    if (keyName !== 'template') continue;
                    let text = '';
                    if (prop.value.type === 'Literal' && typeof prop.value.value === 'string') {
                        text = prop.value.value;
                    } else if (prop.value.type === 'TemplateLiteral') {
                        text = prop.value.quasis.map((q) => q.value.cooked ?? q.value.raw ?? '').join('');
                    }
                    if (INLINE_SVG_TAG_RE.test(text)) {
                        context.report({
                            node: prop.value,
                            message:
                                'Inline <svg> is forbidden in library component templates. Render icons via <pui-icon name="..." /> instead.',
                        });
                    } else if (ICON_URL_RE.test(text)) {
                        context.report({
                            node: prop.value,
                            message:
                                'Icon URLs and SVG data URIs are forbidden in library templates. Register icons through provideIcons() and render via <pui-icon name="..." />.',
                        });
                    }
                }
            },
        };
    },
};

const LEGACY_PREFIX_RE = /\bPUIBE_[A-Z0-9_]*|\bpuibe-[a-z0-9-]+|PUIBE\//;

/**
 * Forbids legacy `PUIBE_*` / `puibe-*` / `PUIBE/` prefixes in library source and templates.
 * Use the generic `PUI_*` / `pui-*` / `PUI/` prefix instead.
 */
const noLegacyPrefixRule = {
    meta: {
        type: 'problem',
        docs: {
            description: 'Disallow legacy PUIBE_ / puibe- / PUIBE/ prefixes; use PUI_ / pui- / PUI/ instead',
        },
        schema: [],
    },
    create(context) {
        const filename = (context.filename || context.getFilename()).replace(/\\/g, '/');
        const checkText = (node, text) => {
            if (!text) return;
            const match = text.match(LEGACY_PREFIX_RE);
            if (match) {
                context.report({
                    node,
                    message: `Legacy prefix "${match[0]}" is forbidden. Use the generic PUI_ / pui- / PUI/ prefix instead.`,
                });
            }
        };

        if (filename.endsWith('.html')) {
            const checkElement = (el) => {
                checkText(el, el.name);
                for (const attr of el.attributes || []) {
                    checkText(attr, attr.name);
                    checkText(attr, attr.value);
                }
            };
            return {
                Element: checkElement,
                Element$1: checkElement,
            };
        }

        return {
            Identifier(node) {
                checkText(node, node.name);
            },
            Literal(node) {
                if (typeof node.value === 'string') {
                    checkText(node, node.value);
                }
            },
            TemplateElement(node) {
                checkText(node, node.value?.cooked ?? node.value?.raw ?? '');
            },
        };
    },
};

function isToolCall(node) {
    return (
        node.type === 'CallExpression' &&
        (node.callee.name === 'defineAppTool' || node.callee.property?.name === 'defineAppTool')
    );
}

function isLazyToolView(loader) {
    if (loader.type !== 'ArrowFunctionExpression' || loader.params.length) return false;
    const call = loader.body;
    if (call.type !== 'CallExpression' || call.arguments.length !== 1) return false;
    const then = call.callee;
    const select = call.arguments[0];
    return (
        then.type === 'MemberExpression' &&
        !then.computed &&
        then.property.name === 'then' &&
        then.object.type === 'ImportExpression' &&
        !then.object.options &&
        /^\.\.?\/[\w./-]+$/.test(getStaticStringValue(then.object.source) ?? '') &&
        select.type === 'ArrowFunctionExpression' &&
        select.params.length === 1 &&
        select.params[0].type === 'Identifier' &&
        select.body.type === 'MemberExpression' &&
        !select.body.computed &&
        select.body.object.type === 'Identifier' &&
        select.body.object.name === select.params[0].name
    );
}

const staticTool = {
    meta: { type: 'problem', schema: [] },
    create(context) {
        return {
            CallExpression(node) {
                if (!isToolCall(node)) return;
                const definition = node.arguments[0];
                const declaration = node.parent;
                const literal = (value) =>
                    value &&
                    (value.type === 'Literal' ||
                        (value.type === 'ObjectExpression' &&
                            value.properties.every(
                                (item) => !item.computed && getPropertyKeyName(item) && literal(item.value)
                            )) ||
                        (value.type === 'ArrayExpression' && value.elements.every(literal)));
                const properties = definition?.type === 'ObjectExpression' ? definition.properties : [];
                const fields = new Map(properties.map((item) => [getPropertyKeyName(item), item.value]));
                if (
                    node.arguments.length !== 1 ||
                    declaration.type !== 'VariableDeclarator' ||
                    declaration.id.type !== 'Identifier' ||
                    declaration.parent.kind !== 'const' ||
                    declaration.parent.parent.type !== 'ExportNamedDeclaration' ||
                    properties.some((item) => item.computed || !getPropertyKeyName(item)) ||
                    fields.size !== properties.length ||
                    !fields.has('input') ||
                    !getStaticStringValue(fields.get('name')) ||
                    !getStaticStringValue(fields.get('description')) ||
                    ['title', 'group', 'shortcut', 'annotations', 'surfaces'].some(
                        (key) => fields.has(key) && !literal(fields.get(key))
                    )
                ) {
                    context.report({
                        node,
                        message: 'Export a named const initialized by defineAppTool with literal metadata.',
                    });
                    return;
                }
                const hints = fields.get('annotations')?.properties ?? [];
                try {
                    toolAnnotations(
                        Object.fromEntries(fields),
                        Object.fromEntries(hints.map((hint) => [getPropertyKeyName(hint), hint.value.value]))
                    );
                } catch (error) {
                    context.report({ node, message: error.message });
                    return;
                }
                if (fields.has('view') && !isLazyToolView(fields.get('view'))) {
                    context.report({
                        node: fields.get('view'),
                        message: "Load the typed view with () => import('./view').then(m => m.View).",
                    });
                }
            },
        };
    },
};

const portableTool = {
    meta: { type: 'problem', schema: [] },
    create(context) {
        const source = context.sourceCode;
        const forbidden = new Set([
            'inject',
            'Injector',
            'window',
            'document',
            'navigator',
            'location',
            'localStorage',
            'sessionStorage',
            'globalThis',
            'process',
            'require',
            'fetch',
            'XMLHttpRequest',
        ]);
        let toolFile = false;
        const imports = [];
        return {
            ImportDeclaration(node) {
                if (node.importKind === 'type') return;
                if (/^(@angular\/|node:|@nexplore\/practices-ui-tailwind$)/.test(node.source.value)) imports.push(node);
                for (const item of node.specifiers)
                    if (item.imported?.name === 'inject') forbidden.add(item.local.name);
            },
            CallExpression(node) {
                if (isToolCall(node)) toolFile = true;
            },
            'Program:exit'() {
                if (!toolFile) return;
                const report = (node) =>
                    context.report({
                        node,
                        message: 'Keep app tools headless. Pass data and cancellation through the tool context.',
                    });
                imports.forEach(report);
                for (const scope of source.scopeManager.scopes) {
                    for (const ref of scope.references) {
                        if (ref.isValueReference === false) continue;
                        if (forbidden.has(ref.identifier.name) && ref.isRead()) report(ref.identifier);
                    }
                }
            },
        };
    },
};

const noUnsafeHtml = {
    meta: { type: 'problem', schema: [] },
    create(context) {
        const sink =
            /^(?:(?:attr\.)?(?:innerHTML|outerHTML|srcdoc)|insertAdjacentHTML|setHTMLUnsafe|bypassSecurityTrust\w+)$/i;
        const report = (node) =>
            context.report({
                node,
                message: 'Render text and explicit DOM nodes. HTML sinks and trust bypasses are forbidden.',
            });
        return {
            MemberExpression(node) {
                const key = node.computed ? getStaticStringValue(node.property) : node.property.name;
                if (key && sink.test(key)) report(node);
            },
            CallExpression(node) {
                const property = node.callee.property;
                const name = property?.name ?? getStaticStringValue(property);
                const index =
                    name === 'setProperty' ? 1 : name === 'setAttribute' ? (node.arguments.length > 2 ? 1 : 0) : -1;
                if (index >= 0 && sink.test(getStaticStringValue(node.arguments[index]) ?? '')) report(node);
            },
            Property(node) {
                const key = getPropertyKeyName(node);
                if (!key) return;
                if (sink.test(key.replace(/^\[|\]$/g, ''))) report(node);
                if (
                    key === 'template' &&
                    /\[(?:attr\.)?(?:innerHTML|outerHTML|srcdoc)\]/i.test(getStaticStringValue(node.value) ?? '')
                )
                    report(node);
            },
            BoundAttribute(node) {
                if (sink.test(node.name)) report(node);
            },
        };
    },
};

module.exports = {
    rules: {
        'no-unsafe-html': noUnsafeHtml,
        'app-tool-portable': portableTool,
        'define-app-tool-static': staticTool,
        'container-layout': {
            meta: { type: 'problem', schema: [] },
            create(context) {
                return {
                    MemberExpression(node) {
                        if (
                            ['window', 'globalThis'].includes(node.object.name) &&
                            ['innerWidth', 'outerWidth', 'matchMedia'].includes(
                                node.property.name ?? node.property.value
                            )
                        ) {
                            context.report({ node, message: 'Measure the shell container instead of the viewport.' });
                        }
                    },
                    ImportDeclaration(node) {
                        if (
                            ['@angular/cdk/layout', 'tailwind-merge', '@nexplore/practices-ng-status'].includes(
                                node.source.value
                            )
                        ) {
                            context.report({
                                node,
                                message:
                                    'Keep viewport, class merging and status dependencies outside standalone blocks.',
                            });
                        }
                    },
                };
            },
        },
        'translated-controls': {
            meta: { type: 'problem', schema: [] },
            create(context) {
                return {
                    Element(node) {
                        for (const attr of node.attributes ?? []) {
                            if (['aria-label', 'placeholder', 'title'].includes(attr.name) && attr.value)
                                context.report({ node: attr, message: 'Resolve control labels through PUI_LABELS.' });
                        }
                        for (const child of node.children ?? []) {
                            if (child.type === 'Text' && /[a-z]/i.test(child.value))
                                context.report({ node: child, message: 'Resolve text through PUI_LABELS.' });
                        }
                    },
                };
            },
        },
        'host-class-convention': hostClassConventionRule,
        'no-tailwind-raw-values': noTailwindRawValuesRule,
        'no-host-class-binding-override': noHostClassBindingOverrideRule,
        'table-templates-microsyntax': tableTemplatesMicrosyntaxRule,
        'no-inline-svg-or-icon-url': noInlineSvgOrIconUrlRule,
        'no-legacy-prefix': noLegacyPrefixRule,
    },
};

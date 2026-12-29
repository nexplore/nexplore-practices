import { defineAppTool, type PuiToolContext } from '@nexplore/practices-ui-tailwind/agent';
import { z } from 'zod';
import { GuideFeature, libraryQuestion, searchGuide, symbolsFor } from '../guide/catalog-search';
import { catalog } from '../guide/features';
import { guidance } from '../guide/guidance';
import { library } from './generated/library';

/** Project only the public API, never source files or executable markup, from the generated component registry. */
interface Declaration {
    readonly symbol: string;
    readonly component?: string;
    readonly entryPoint: string;
    readonly selector: string;
    readonly hostClass: string | null;
    readonly variants: readonly string[];
    readonly tokens: readonly string[];
    readonly inputs: readonly { name: string; type: string; required: boolean }[];
    readonly outputs: readonly { name: string; type: string }[];
    readonly slots: readonly string[];
    readonly examples: readonly { story: string; template: string }[];
}

export interface GuideRegistry {
    readonly components: readonly { name: string; declarations: readonly Declaration[] }[];
    readonly references: readonly PublicReference[];
    readonly demos: Readonly<Record<string, string>>;
}

interface GuideContext extends PuiToolContext {
    readonly registry?: GuideRegistry;
}

const binding = z.strictObject({ name: z.string(), type: z.string() });
const api = z.strictObject({
    addComponent: z.string().optional(),
    symbol: z.string(),
    entryPoint: z.string(),
    selector: z.string(),
    hostClass: z.string().nullable(),
    variants: z.array(z.string()),
    tokens: z.array(z.string()),
    inputs: z.array(z.strictObject({ name: z.string(), type: z.string(), required: z.boolean() })),
    outputs: z.array(binding),
    slots: z.array(z.string()),
    example: z.strictObject({ story: z.string(), template: z.string() }).optional(),
});
const reference = z.strictObject({
    demo: z.string().optional(),
    name: z.string(),
    group: z.string(),
    description: z.string(),
    readiness: z.string().optional(),
    use: z.string(),
    avoid: z.string(),
    caution: z.string(),
    related: z.array(z.string()),
    symbols: z.array(z.string()),
    api: z.array(api),
});

const referenceSection = z.enum(['api', 'code', 'styles']);
const publicReference = z.strictObject({
    name: z.string(),
    kind: z.enum(['class', 'interface', 'type', 'function', 'constant', 'enum']),
    entryPoint: z.string(),
    description: z.string().optional(),
    definition: z.string().optional(),
    signatures: z.array(z.string()),
    properties: z.array(z.string()),
});
type PublicReference = z.infer<typeof publicReference>;

export function identifiers(query: string): string[] {
    return query.match(/[A-Za-z_$][\w$]*/g) ?? [];
}
export const guideInput = z.strictObject({
    query: z.string().min(1).max(240).describe('Component or topic, for example Combobox or Select vs Combobox'),
    section: referenceSection.optional(),
});
/** Selecting a tab belongs to the host. The model only has to supply a search query. */
export const guideChatQuery = guideInput.pick({ query: true });

export const guideResult = z.strictObject({
    total: z.number().int().min(0),
    items: z.array(reference).max(6),
    section: referenceSection.optional(),
    reference: publicReference.optional(),
    library: z
        .strictObject({
            name: z.string(),
            setup: z.string(),
            example: z.string(),
            requirements: z.array(z.strictObject({ name: z.string(), range: z.string() })),
            examples: z.number().int(),
            groups: z.array(z.string()),
        })
        .optional(),
});
export type GuideResult = z.infer<typeof guideResult>;
export type GuideEntry = GuideResult['items'][number];

function publicApi(declaration: Declaration) {
    const { symbol, selector, entryPoint, inputs, outputs, slots, examples, hostClass, variants, tokens } = declaration;
    const example = examples.find(({ template }) => template.length <= 2200);
    return {
        ...(entryPoint === library.name && declaration.component && /^[a-z0-9-]+$/.test(declaration.component)
            ? { addComponent: 'ng g ' + library.name + ':add-component --names ' + declaration.component }
            : {}),
        symbol,
        selector,
        entryPoint,
        hostClass,
        variants: [...variants],
        tokens: [...tokens],
        inputs: inputs.map(({ name, type, required }) => ({ name, type, required })),
        outputs: outputs.map(({ name, type }) => ({ name, type })),
        slots: [...slots],
        ...(example ? { example: { story: example.story, template: example.template } } : {}),
    };
}

const identifier = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

export function requestedSection(query: string) {
    if (/\b(?:css|styles?|styling|tokens?|variants?|host class)\b/i.test(query)) return 'styles';
    if (/\b(?:code|template|markup|snippet|storybook|install|set up|how (?:do i|can i|to) (?:add|use))\b/i.test(query))
        return 'code';
    if (
        /\b(?:api|imports?|selectors?|inputs|outputs|bindings?|properties|slots?|pui[-_A-Za-z0-9]+|defineAppTool)\b/i.test(
            query
        )
    )
        return 'api';
    return undefined;
}

export function guideEntry(
    feature: GuideFeature,
    query = '',
    declarations?: ReadonlyMap<string, Declaration>
): GuideEntry {
    const { name, group, description, readiness } = feature;
    const { use, avoid, caution, related } = guidance[name];
    const target = identifier(query);
    const symbols = [...symbolsFor(feature)];
    const rank = (symbol: string) => {
        const key = identifier(symbol.replace(/(Component|Directive)$/, ''));
        if (target.includes(identifier(symbol))) return 5;
        if (target.includes(key)) return 4;
        if (key === 'pui' + target || key === 'pui' + identifier(name).replace(/s$/, '')) return 3;
        if (identifier(name).endsWith(key.slice(3))) return 2;
        return symbol.endsWith('Component') ? 1 : 0;
    };
    symbols.sort((a, b) => rank(b) - rank(a));
    const api = symbols.flatMap((symbol) => {
        const part = declarations?.get(symbol);
        return part ? [publicApi(part)] : [];
    });
    return { name, group, description, readiness, use, avoid, caution, related: [...related], symbols, api };
}

export const searchComponents = defineAppTool({
    name: 'search_components',
    title: 'Component guide',
    description:
        'Find Practices UI setup instructions, compare components or look up public exports, selectors, inputs, outputs, CSS tokens and examples.',
    surfaces: ['mcp'],
    input: guideInput,
    output: guideResult,
    view: () => import('./guide-view').then((m) => m.GuideView),
    annotations: { readOnlyHint: true, openWorldHint: false },
    async run({ query, section }, ctx: GuideContext): Promise<GuideResult> {
        ctx.signal.throwIfAborted();
        const registry = ctx.registry;
        if (registry) {
            // Entries shared by multiple packages are sorted by the shortest public import first.
            for (const name of identifiers(query)) {
                const reference = registry.references.find((item) => item.name === name);
                if (reference) return { total: 0, items: [], reference };
            }
        }
        if (libraryQuestion(query)) {
            return {
                total: 0,
                items: [],
                library: {
                    ...library,
                    examples: catalog.length,
                    groups: [...new Set(catalog.map((item) => item.group))],
                },
            };
        }
        const matches = searchGuide(query);
        const declarations = new Map(
            registry?.components.flatMap(({ name, declarations }) =>
                declarations.map((part) => [part.symbol, { ...part, component: name }] as const)
            )
        );
        return {
            total: matches.length,
            section: section ?? (matches.length === 1 ? requestedSection(query) : undefined),
            items: matches.slice(0, 6).map((feature) => ({
                ...guideEntry(feature, query, declarations),
                demo: registry?.demos[feature.route],
            })),
        };
    },
});

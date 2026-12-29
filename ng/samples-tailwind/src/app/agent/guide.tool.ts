import { defineAppTool, type PuiToolContext } from '@nexplore/practices-ui-tailwind/agent';
import { z } from 'zod';
import { GuideFeature, libraryQuestion, searchGuide, symbolsFor } from '../guide/catalog-search';
import { catalog } from '../guide/features';
import { guidance } from '../guide/guidance';
import { library } from './generated/library';

const binding = z.strictObject({ name: z.string(), type: z.string() });
const inputBinding = z.strictObject({ name: z.string(), type: z.string(), required: z.boolean() });
const story = z.strictObject({ story: z.string(), template: z.string() });
const api = z.strictObject({
    addComponent: z.string().optional(),
    symbol: z.string(),
    entryPoint: z.string(),
    selector: z.string(),
    hostClass: z.string().nullable(),
    variants: z.array(z.string()),
    tokens: z.array(z.string()),
    inputs: z.array(inputBinding),
    outputs: z.array(binding),
    slots: z.array(z.string()),
    example: story.optional(),
});

// Project only public fields. Registry entries and their bindings carry additional source metadata.
const declaration = z.object({
    ...api.omit({ addComponent: true, example: true }).shape,
    inputs: z.array(z.object(inputBinding.shape)),
    outputs: z.array(z.object(binding.shape)),
    examples: z.array(z.object(story.shape)),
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
export const guideRegistry = z
    .object({
        components: z.array(z.object({ name: z.string(), declarations: z.array(declaration) })),
        references: z.array(publicReference),
        demos: z.record(z.string(), z.string()),
    })
    .transform(({ components, references, demos }) => ({
        declarations: new Map(
            components.flatMap(({ name, declarations }) =>
                declarations.map((part) => [part.symbol, publicApi(name, part)] as const)
            )
        ),
        references,
        demos,
    }));
export type GuideRegistry = z.infer<typeof guideRegistry>;

interface GuideContext extends PuiToolContext {
    readonly registry?: GuideRegistry;
}

export function identifiers(query: string): string[] {
    return query.match(/[A-Za-z_$][\w$]*/g) ?? [];
}
export const input = z.strictObject({
    query: z.string().min(1).max(240).describe('Component or topic, for example Combobox or Select vs Combobox'),
    section: referenceSection.optional(),
});
/** Selecting a tab belongs to the host. The model only has to supply a search query. */
export const guideChatQuery = input.pick({ query: true });
export type GuideQuery = z.infer<typeof input>;

export const output = z.strictObject({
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
export type GuideResult = z.infer<typeof output>;
export type GuideEntry = GuideResult['items'][number];

export const searchComponents = defineAppTool({
    name: 'search_components',
    title: 'Component guide',
    description:
        'Find Practices UI setup instructions, compare components or look up public exports, selectors, inputs, outputs, CSS tokens and examples.',
    surfaces: ['mcp'],
    annotations: { openWorldHint: false },
    input,
    output,
    read,
    view: () => import('./guide-view').then((m) => m.GuideView),
});

function publicApi(component: string, { examples, ...fields }: z.infer<typeof declaration>) {
    const example = examples.find(({ template }) => template.length <= 2200);
    return {
        ...fields,
        ...(fields.entryPoint === library.name && /^[a-z0-9-]+$/.test(component)
            ? { addComponent: 'ng g ' + library.name + ':add-component --names ' + component }
            : {}),
        ...(example ? { example } : {}),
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

function guideEntry(feature: GuideFeature, query: string, registry?: GuideRegistry): GuideEntry {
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
        const part = registry?.declarations.get(symbol);
        return part ? [part] : [];
    });
    return {
        name,
        group,
        description,
        readiness,
        use,
        avoid,
        caution,
        related: [...related],
        symbols,
        api,
        demo: registry?.demos[feature.route],
    };
}

function read({ query, section }: GuideQuery, { registry }: GuideContext): GuideResult {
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
    return {
        total: matches.length,
        section: section ?? (matches.length === 1 ? requestedSection(query) : undefined),
        items: matches.slice(0, 6).map((feature) => guideEntry(feature, query, registry)),
    };
}

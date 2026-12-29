import { computed } from '@angular/core';
import {
    isPuiChangeSet,
    PuiChatMessage,
    PuiChatSuggestion,
    PuiChatTool,
    PuiChatToolSource,
    PuiChatToolSummary,
} from '@nexplore/practices-ui-tailwind';

import { z } from 'zod';
import { InventoryRow, listInventory, matching, proposePublication, stockSummary } from '../agent/inventory.tool';

export const pinInput = z.strictObject({ name: z.string().trim().min(1).max(40) });

export const checkStock = {
    label: 'Check stock',
    prompt: { text: 'How many units are in stock across all products?', allowedTools: [listInventory.name] },
    description: 'Browse all products',
    icon: 'search',
} as const satisfies PuiChatSuggestion;

/** Starter cards, quick actions and inline checks share the same tool limits. */
export const starters = [
    checkStock,
    {
        label: 'Review drafts',
        prompt: { text: 'Propose publishing products.', allowedTools: [proposePublication.name] },
        description: 'Choose what to publish',
        icon: 'file',
    },
    {
        label: 'Pin Notebook',
        prompt: { text: 'Pin Notebook here', allowedTools: ['pin_product'] },
        description: 'Keep it in view',
        icon: 'pin',
    },
] as const satisfies readonly PuiChatSuggestion[];

/** A fluent answer can come from the model alone. Use the actual turn, never keywords in its text. */
export function answeredWithoutLookup(message: PuiChatMessage | undefined) {
    return (
        message?.role === 'assistant' &&
        message.modelId !== 'scripted' &&
        message.parts.some((part) => part.type === 'text' && part.text.trim()) &&
        !message.parts.some((part) => part.type === 'tool-call')
    );
}

const commit = z.strictObject({
    input: proposePublication.input,
    ids: z.array(z.string()).min(1),
});

/** Resolve the requested IDs against the host's own examples, independent of what a view displays. */
export function inventorySummary(name: string, input: unknown): PuiChatToolSummary | undefined {
    if (name === 'pin_product') {
        const product = pinInput.safeParse(input);
        if (!product.success) return;
        return {
            title: 'Pin a product',
            description: 'Keep “' + product.data.name + '” above this chat until you unpin it or reload.',
            approveLabel: 'Pin product',
        };
    }
    if (name === listInventory.name) {
        const filter = listInventory.input.safeParse(input);
        if (!filter.success) return;
        const query = filter.data.query.trim();
        return { title: query ? 'Stock for “' + query + '”' : 'Stock check', description: listInventory.description };
    }
    if (name === proposePublication.name) {
        const filter = proposePublication.input.safeParse(input);
        if (!filter.success) return;
        const query = filter.data.query.trim();
        const scope = query ? 'products matching “' + query + '”' : 'all ' + matching('').length + ' products';
        return {
            title: proposePublication.title ?? proposePublication.name,
            description: 'Choose from ' + scope + '. You’ll confirm your selection before anything changes.',
            approveLabel: 'Choose products',
        };
    }
    if (name !== proposePublication.name + '.commit') return;
    const request = commit.safeParse(input);
    if (!request.success) return;
    const { ids, input: filter } = request.data;
    const products = new Map(matching(filter.query).map((row) => [row.id, row.name]));
    if (new Set(ids).size !== ids.length || ids.some((id) => !products.has(id))) return;
    return {
        title: ids.length === 1 ? 'Publish 1 product' : 'Publish ' + ids.length + ' products',
        description: 'Only the demo copy will change.\n\n' + ids.map((id) => products.get(id)).join(', '),
        approveLabel: ids.length === 1 ? 'Publish product' : 'Publish selection',
    };
}

/** A single match has just one quantity. A count of matching products is useful only for a list. */
function stockResult(items: readonly InventoryRow[]) {
    if (!items.length) return { products: [] };
    if (items.length === 1) {
        const { name, stock, status } = items[0];
        return { product: name, unitsInStock: stock, publicationStatus: status };
    }
    const outOfStock = items.filter((item) => item.stock === 0).map((item) => item.name);
    return {
        products: items.map(({ name, stock, status }) => ({ name, unitsInStock: stock, status })),
        stockSummary: stockSummary(items),
        ...(outOfStock.length ? { outOfStock } : {}),
    };
}

/** The view keeps the original response. Give the model explicit units and keep review details in the view. */
export function inventoryTools(source: PuiChatToolSource): PuiChatToolSource {
    const tools = computed(() =>
        source.tools().map((tool): PuiChatTool => {
            if (tool.name !== listInventory.name && tool.name !== proposePublication.name) return tool;
            return {
                ...tool,
                async execute(input, signal) {
                    const result = await tool.execute(input, signal);
                    if (result.isError) return result;
                    if (tool.name === listInventory.name) {
                        const parsed = await listInventory.output?.['~standard'].validate(result.data);
                        if (!parsed || parsed.issues) return { isError: true, data: 'Invalid inventory response.' };
                        return { view: result.view, data: stockResult(parsed.value.items) };
                    }
                    if (!isPuiChangeSet(result.data))
                        return { isError: true, data: 'No publication proposal available.' };
                    return {
                        view: result.view,
                        data: {
                            draftProducts: result.data.rows.length,
                            status: 'Proposed for review',
                            published: false,
                        },
                    };
                },
            };
        })
    );
    return { tools };
}

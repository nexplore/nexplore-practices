import { computed } from '@angular/core';
import { isPuiChangeSet, PuiChatTool, PuiChatToolSource, PuiChatToolSummary } from '@nexplore/practices-ui-tailwind';

import { z } from 'zod';
import { listInventory, matching, proposePublication } from '../agent/inventory.tool';

export const pinInput = z.strictObject({ name: z.string().trim().min(1).max(40) });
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
        if (!listInventory.input.safeParse(input).success) return;
        return { title: listInventory.title ?? listInventory.name, description: listInventory.description };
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

/** The view receives all diffs. The model only needs the outcome of the proposal step. */
export function inventoryTools(source: PuiChatToolSource): PuiChatToolSource {
    const tools = computed(() =>
        source.tools().map((tool): PuiChatTool => {
            if (tool.name !== 'inventory_publish') return tool;
            return {
                ...tool,
                async execute(input, signal) {
                    const result = await tool.execute(input, signal);
                    if (result.isError) return result;
                    if (!isPuiChangeSet(result.data))
                        return { isError: true, data: 'No publication proposal available.' };
                    return {
                        view: result.view,
                        data:
                            result.data.rows.length +
                            (result.data.rows.length === 1 ? ' draft product' : ' draft products') +
                            ' proposed for review. Nothing has been published or saved.',
                    };
                },
            };
        })
    );
    return { tools };
}

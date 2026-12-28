import { defineAppTool } from '@nexplore/practices-ui-tailwind/agent';
import type { PuiChangeSetDto } from '@nexplore/practices-ui-tailwind';
import { z } from 'zod';

const products = [
    'Notebook',
    'Sketchbook',
    'Planner',
    'Journal',
    'Envelope',
    'Folder',
    'Pencil',
    'Fountain pen',
    'Marker',
    'Highlighter',
    'Brush',
    'Ink',
    'Ruler',
    'Eraser',
    'Sharpener',
    'Stencil',
    'Tape',
    'Glue',
    'Binder',
    'Document tray',
    'Pencil case',
    'Storage box',
    'Clips',
    'Labels',
];
export const inventoryRow = z.strictObject({
    id: z.string(),
    name: z.string(),
    stock: z.number().int(),
    status: z.enum(['Draft', 'Published']),
});
export type InventoryRow = z.infer<typeof inventoryRow>;
function inventory(): InventoryRow[] {
    return products.map((name, index) => ({
        id: 'item-' + String(index + 1).padStart(2, '0'),
        name,
        stock: (index * 13 + 8) % 59,
        status: 'Draft',
    }));
}
const filter = z.strictObject({ query: z.string().max(40, 'Enter at most 40 characters.').default('') });

export function matching(query: string) {
    return inventory().filter((item) => item.name.toLowerCase().includes(query.trim().toLowerCase()));
}

export const listInventory = defineAppTool({
    name: 'inventory_list',
    // Chat consumes both inventory tools through the MCP server, including on the actions page.
    surfaces: ['palette', 'shortcut', 'toolbar', 'menu', 'webmcp', 'mcp'],
    title: 'List inventory',
    description: 'List stock and publication status for products matching a name. An empty query lists all products.',
    shortcut: 'g i',
    group: 'Inventory',
    input: filter,
    output: z.strictObject({ items: z.array(inventoryRow) }),
    view: { module: './inventory-view', component: 'InventoryView' },
    annotations: { readOnlyHint: true, openWorldHint: false },
    async run({ query }, ctx) {
        ctx.signal.throwIfAborted();
        return { items: matching(query) };
    },
});

export const proposePublication = defineAppTool({
    name: 'inventory_publish',
    surfaces: ['palette', 'shortcut', 'toolbar', 'menu', 'webmcp', 'mcp'],
    title: 'Review publication',
    description: 'Propose publishing products matching a name. An empty query proposes all products. Nothing is saved.',
    shortcut: 'g p',
    group: 'Inventory',
    input: filter,
    view: { module: './publication-view', component: 'PublicationView' },
    annotations: { readOnlyHint: false, consequentialHint: true, openWorldHint: false },
    async run({ query }, ctx): Promise<PuiChangeSetDto> {
        ctx.signal.throwIfAborted();
        const items = matching(query);
        if (!items.length) throw new Error('No matching products');
        return {
            version: 1,
            summary: 'Publish inventory',
            rows: items.map(({ id, name, status }) => ({
                id,
                name,
                kind: 'update',
                changes: [{ kind: 'status', label: 'Visibility', from: status, to: 'Published' }],
            })),
        };
    },
    async commit({ query }, ids, ctx) {
        ctx.signal.throwIfAborted();
        const records = new Map(matching(query).map((row) => [row.id, row]));
        if (!ids.length || new Set(ids).size !== ids.length) throw new Error('Invalid selection');
        const selected = ids.map((id) => {
            const row = records.get(id);
            if (!row) throw new Error('Invalid selection');
            return row;
        });
        return selected.map((row) => {
            const { id } = row;
            if (row.id === 'item-07' && ids.length > 1)
                return {
                    id,
                    status: 'failed' as const,
                    error: 'Pencil was locked. Retry this row.',
                };
            row.status = 'Published';
            return { id, status: 'applied' as const };
        });
    },
});

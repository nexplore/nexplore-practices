import { z } from 'zod';
import { defineAppTool } from '../index';

export const findProduct = defineAppTool({
    name: 'product_find',
    title: 'Find products',
    description: 'Find matching products by name.',
    input: z.strictObject({ query: z.string().min(1).max(32) }),
    annotations: { readOnlyHint: true },
    async run({ query }, ctx) {
        ctx.signal.throwIfAborted();
        return ['Pencil', 'Pen', 'Ink'].filter((name) => name.toLowerCase().includes(query.toLowerCase()));
    },
});

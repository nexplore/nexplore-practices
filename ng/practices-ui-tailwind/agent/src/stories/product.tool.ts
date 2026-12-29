import { z } from 'zod';
import { defineAppTool } from '../index';

export const productFilter = z.strictObject({ query: z.string().min(1).max(32) });
export const productResult = z.strictObject({ matches: z.array(z.string()) });

export const findProduct = defineAppTool({
    name: 'product_find',
    title: 'Find products',
    description: 'Find matching products by name.',
    input: productFilter,
    output: productResult,
    view: () => import('./product-view').then((m) => m.ProductView),
    annotations: { readOnlyHint: true },
    async run({ query }, ctx) {
        ctx.signal.throwIfAborted();
        const matches = ['Pencil', 'Pen', 'Ink'].filter((name) => name.toLowerCase().includes(query.toLowerCase()));
        return { matches };
    },
});

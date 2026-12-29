import { z } from 'zod';
import { defineAppTool } from '../index';

export const input = z.strictObject({ query: z.string().min(1).max(32) });
export const output = z.strictObject({ matches: z.array(z.string()) });
const products = ['Pencil', 'Pen', 'Ink'];

export const findProduct = defineAppTool({
    name: 'product_find',
    title: 'Find products',
    description: 'Find matching products by name.',
    input,
    output,
    read: ({ query }) => ({ matches: products.filter((name) => name.toLowerCase().includes(query.toLowerCase())) }),
    view: () => import('./product-view').then((m) => m.ProductView),
});

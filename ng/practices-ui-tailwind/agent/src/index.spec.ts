import { expect, it } from '@jest/globals';
import { z } from 'zod';
import { appToolAction, defineAppTool, toolInputSchema, validateToolValue } from './index';

export const search = defineAppTool({
    name: 'search',
    description: 'Search records',
    input: z.strictObject({ term: z.string().min(2) }),
    annotations: { readOnlyHint: true },
    async run({ term }, ctx) {
        return { term, origin: ctx.origin };
    },
});
it('uses one schema to describe input and validate it before running a portable tool', async () => {
    expect(toolInputSchema(search.input)).toMatchObject({
        properties: { term: { minLength: 2 } },
        required: ['term'],
        additionalProperties: false,
    });
    await expect(validateToolValue(search.input, { term: 'a' })).rejects.toThrow();
    const value = await validateToolValue(search.input, { term: 'abc' });
    const action = appToolAction(search);
    expect(action.input).toBe(search.input);
    const context = { signal: new AbortController().signal, origin: 'agent-mcp' as const };
    await expect(action.run(value, context)).resolves.toEqual(await search.run(value, context));
});

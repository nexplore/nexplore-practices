import { expect, it } from '@jest/globals';
import { z } from 'zod';
import { appToolAction, defineAppTool, toolInputSchema, validateToolValue } from './index';
import { toolAnnotations } from './tool-annotations';

export const search = defineAppTool({
    name: 'search',
    description: 'Search records',
    input: z.strictObject({ term: z.string().min(2) }),
    read: ({ term }, ctx) => ({ term, origin: ctx.origin }),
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
    expect(action.annotations).toEqual({ readOnlyHint: true });
    const context = { signal: new AbortController().signal, origin: 'agent-mcp' as const };
    await expect(action.run(value, context)).resolves.toEqual(await search.run(value, context));
});

it('always returns a promise and checks cancellation before invoking a synchronous read', async () => {
    const controller = new AbortController();
    const context = { signal: controller.signal, origin: 'agent-webmcp' as const };
    const result = await search.run({ term: 'ink' }, context);
    expect(result).toEqual({ term: 'ink', origin: 'agent-webmcp' });
    controller.abort();
    await expect(search.run({ term: 'ink' }, context)).rejects.toMatchObject({ name: 'AbortError' });
});

it('rejects ambiguous permissions even when the definition came from untyped code', () => {
    const read = () => [];
    const proposal = { propose: read, commit: read, view: read };
    expect(() => toolAnnotations({})).toThrow();
    expect(() => toolAnnotations({ read, ...proposal })).toThrow();
    expect(() => toolAnnotations({ read }, { destructiveHint: true })).toThrow();
    expect(() => toolAnnotations({ read, view: read })).toThrow();
    expect(() => toolAnnotations({ ...proposal, commit: undefined })).toThrow();
    expect(() => toolAnnotations({ ...proposal, view: undefined })).toThrow();
    expect(() => toolAnnotations({ ...proposal, output: search.input })).toThrow();
    // @ts-expect-error Neither a JavaScript caller nor a static manifest may override confirmation.
    expect(() => toolAnnotations(proposal, { readOnlyHint: true })).toThrow();
});

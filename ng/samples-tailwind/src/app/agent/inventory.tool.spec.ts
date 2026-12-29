import { expect, it } from '@jest/globals';
import { validateToolValue } from '@nexplore/practices-ui-tailwind/agent';
import { listInventory, proposePublication } from './inventory.tool';

const context = { signal: new AbortController().signal, origin: 'agent-mcp' as const };
it('keeps review and commit separate and cancels both before starting work', async () => {
    expect(listInventory.annotations).toEqual({ readOnlyHint: true, openWorldHint: false });
    expect(listInventory.commit).toBeUndefined();
    expect(proposePublication.annotations).toEqual({
        readOnlyHint: false,
        consequentialHint: true,
        openWorldHint: false,
    });
    const stop = new AbortController();
    stop.abort();
    const aborted = { ...context, signal: stop.signal };
    const filter = { query: 'does not exist' };
    await expect(proposePublication.run(filter, context)).rejects.toThrow('No matching products');
    await expect(proposePublication.run(filter, aborted)).rejects.toMatchObject({ name: 'AbortError' });
    await expect(proposePublication.commit(filter, [], aborted)).rejects.toMatchObject({ name: 'AbortError' });
});

it('validates filters and keeps proposal, apply and retry isolated from the fixture', async () => {
    await expect(validateToolValue(listInventory.input, { query: 'x'.repeat(41) })).rejects.toThrow();
    const filter = await validateToolValue(proposePublication.input, {});
    const proposal = await proposePublication.run(filter, context);
    expect(proposal.rows).toHaveLength(24);
    const result = await proposePublication.commit(
        filter,
        proposal.rows.map((row) => row.id),
        context
    );
    const failed = result.filter((item) => item.status === 'failed');
    expect(failed).toHaveLength(1);
    const ids = [failed[0].id];
    await expect(proposePublication.commit(filter, ids, context)).resolves.toEqual([{ id: ids[0], status: 'applied' }]);
    await expect(proposePublication.commit({ query: 'ink' }, ids, context)).rejects.toThrow();
    await expect(proposePublication.commit(filter, [...ids, ...ids], context)).rejects.toThrow();
    const after = await listInventory.run(filter, context);
    expect(after.items.every((item) => item.status === 'Draft')).toBe(true);
});

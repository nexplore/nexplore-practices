import { expect, it } from '@jest/globals';
import { validateToolValue } from '@nexplore/practices-ui-tailwind/agent';
import { listInventory, proposePublication } from './inventory.tool';

const context = { signal: new AbortController().signal, origin: 'agent-mcp' as const };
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

import '@angular/compiler';
import { expect, it } from '@jest/globals';
import { OrderDirection } from '@nexplore/practices-ng-list-view-source';
import { firstValueFrom } from 'rxjs';
import { createTableLoader, generateListEntries, SampleType } from './table-data';

it('reports the filtered total before paging and keeps equal sort keys in source order', async () => {
    const rows = Array.from({ length: 8 }, (_, id) => ({ id, name: id === 6 ? 'A' : 'B', active: id % 2 === 1 }));
    const load = createTableLoader(rows, 0);
    const result = await firstValueFrom(
        load({
            filter: { active: false },
            orderings: [{ field: 'name', direction: OrderDirection.Asc }],
            skip: 1,
            take: 2,
        })
    );
    expect(result.total).toBe(4);
    expect(result.data.map((item) => item.id)).toEqual([0, 2]);
});

it('keeps table and detail records consistent across pages and repeated loads', async () => {
    const rows = generateListEntries(10);
    const load = createTableLoader(rows, 0);
    const query = { filter: { type: SampleType.Type1, active: null }, take: 2 };
    const first = await firstValueFrom(load(query));
    const second = await firstValueFrom(load({ ...query, skip: 2 }));
    expect([...first.data, ...second.data]).toEqual(rows.filter((row) => row.type === SampleType.Type1));
    expect(await firstValueFrom(load(query))).toEqual(first);
});

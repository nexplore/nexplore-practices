import { IQueryParamsWithFilter, OrderDirection } from '@nexplore/practices-ng-list-view-source';
import { map, timer } from 'rxjs';

export interface SampleModel {
    id: number;
    name: string;
    created: Date;
}

export enum SampleType {
    Type1 = 'type1',
    Type2 = 'type2',
    Type3 = 'type3',
}

export interface SampleListEntry {
    id: string;
    type: SampleType;
    name: string;
    active: boolean;
}

export function generateSampleData(size: number): SampleModel[] {
    return Array.from({ length: size }, (_, id) => ({ id, name: `Eintrag ${id}`, created: new Date() }));
}

export function generateListEntries(size: number): SampleListEntry[] {
    const types = Object.values(SampleType);
    return Array.from({ length: size }, (_, id) => ({
        id: String(id),
        name: `Item ${id}`,
        type: types[id % types.length],
        active: id % 4 !== 0,
    }));
}

/** Each load queries the same rows, so a page change cannot change the available records. */
export function createTableLoader<T extends object>(rows: readonly T[], delay = 1000) {
    return ({ filter, orderings, skip = 0, take }: IQueryParamsWithFilter<unknown>) => {
        const filters = Object.entries(filter ?? {}).filter(([, value]) => value != null);
        const filtered = rows.filter((row) =>
            filters.every(([key, value]) => String(row[key as keyof T] ?? '').includes(String(value)))
        );
        const ordering = orderings?.[0];
        if (ordering) {
            const field = ordering.field as keyof T;
            const direction = ordering.direction === OrderDirection.Asc ? 1 : -1;
            filtered.sort((a, b) => {
                if (a[field] < b[field]) return -direction;
                if (a[field] > b[field]) return direction;
                return 0;
            });
        }
        const data = filtered.slice(skip, take == null ? undefined : skip + take);
        return timer(delay).pipe(map(() => ({ data, total: filtered.length })));
    };
}

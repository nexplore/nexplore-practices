import { signal } from '@angular/core';
import { defaultColumnValue, defineTableFeature, ROW_STAGE } from '../table-feature';
import { SORTING_STATE, TableSort, TableSortDirection } from '../table-state';

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

/** Compares two sort values: `null`/`undefined` last, numbers and dates numerically, the rest as text. */
export function compareSortValues(a: unknown, b: unknown): number {
    if (a === b) return 0;
    if (a === null || a === undefined) return 1;
    if (b === null || b === undefined) return -1;
    if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
    if (typeof a === 'number' && typeof b === 'number') return a - b;
    if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b);
    return collator.compare(String(a), String(b));
}

/**
 * Sorting by one or more columns (`SORTING_STATE`). Sorts the rows at `ROW_STAGE.sort` unless a data source sorts
 * (`MANUAL_STATE.sorting`).
 */
export const SORTING = defineTableFeature('sorting', ({ table, addRowTransform }) => {
    const sort = table.state(SORTING_STATE);
    /** Whether a toggle with `multi` adds to the sort instead of replacing it */
    const multi = signal(false);

    addRowTransform(ROW_STAGE.sort, (rows) => {
        const sorts = sort();
        if (!sorts.length || table.isManual('sorting')) return rows;
        const readers = sorts.map((s) => {
            const def = table.columnDef(s.id);
            const value = def?.sortValue ?? ((item: unknown) => defaultColumnValue(item, s.id));
            return { value, factor: s.direction === 'desc' ? -1 : 1 };
        });
        return [...rows].sort((a, b) => {
            for (const { value, factor } of readers) {
                const av = value(a.item);
                const bv = value(b.item);
                const result = compareSortValues(av, bv);
                // null/undefined stay last in both directions
                if (result !== 0) return av == null || bv == null ? result : result * factor;
            }
            return a.index - b.index;
        });
    });

    const direction = (id: string): TableSortDirection | null => sort().find((s) => s.id === id)?.direction ?? null;

    return {
        sort: sort.asReadonly(),
        multi,
        direction,
        /** Position in a multi-column sort, starting at 1; `null` if the column is not sorted */
        priority: (id: string): number | null => {
            const index = sort().findIndex((s) => s.id === id);
            return index < 0 ? null : index + 1;
        },
        isSortable: (id: string) => !!table.columnDef(id)?.sortable,
        /** Cycles the column: ascending, descending, unsorted. With `additive` (and `multi`) other sorts stay. */
        toggle: (id: string, additive = false) => {
            const current = direction(id);
            const next: TableSortDirection | null = current === null ? 'asc' : current === 'asc' ? 'desc' : null;
            const keep = additive && multi() ? sort().filter((s) => s.id !== id) : [];
            const replaced = sort().map((s) => (s.id === id && next ? { id, direction: next } : s));
            if (additive && multi() && current !== null && next !== null) {
                sort.set(replaced);
            } else {
                sort.set(next ? [...keep, { id, direction: next }] : keep);
            }
        },
        set: (value: readonly TableSort[]) => sort.set(value),
        clear: () => sort.set([]),
    };
});

export type SortingApi = ReturnType<typeof SORTING.setup>;

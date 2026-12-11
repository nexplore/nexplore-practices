import { signal } from '@angular/core';
import { defaultColumnValue, defineTableFeature, ROW_STAGE } from '../table-feature';
import { FILTER_STATE } from '../table-state';

const isEmptyFilter = (value: unknown) => value === undefined || value === null || value === '';

function containsText(value: unknown, search: string): boolean {
    if (value === null || value === undefined) return false;
    const text = value instanceof Date ? value.toLocaleDateString() : String(value);
    return text.toLocaleLowerCase().includes(search.toLocaleLowerCase());
}

/**
 * Global filter (text search over all columns) and column filters (`FILTER_STATE`), applied at `ROW_STAGE.filter`
 * unless a data source filters (`MANUAL_STATE.filtering`).
 *
 * Column filters use the column's `filterFn` (the hook for custom filters); the default matches text case-insensitively.
 */
export const FILTERING = defineTableFeature('filtering', ({ table, addRowTransform }) => {
    const filter = table.state(FILTER_STATE);
    /** Matches an item against the global filter text; default: any column value contains the text */
    const globalFilterFn = signal<((item: unknown, search: string) => boolean) | null>(null);

    addRowTransform(ROW_STAGE.filter, (rows) => {
        const { global, columns } = filter();
        const active = Object.entries(columns).filter(([, value]) => !isEmptyFilter(value));
        if ((!global && !active.length) || table.isManual('filtering')) return rows;

        const defs = table.columnDefs();
        const custom = globalFilterFn();
        const matchesGlobal = (item: unknown) =>
            custom
                ? custom(item, global)
                : defs.some((def) =>
                      containsText(
                          def.filterValue ? def.filterValue(item as never) : defaultColumnValue(item, def.id),
                          global,
                      ),
                  );
        const columnMatchers = active.map(([id, value]) => {
            const def = table.columnDef(id);
            return (item: unknown) =>
                def?.filterFn
                    ? def.filterFn(item as never, value)
                    : containsText(def?.filterValue?.(item as never) ?? defaultColumnValue(item, id), String(value));
        });

        return rows.filter(
            (row) => (!global || matchesGlobal(row.item)) && columnMatchers.every((matches) => matches(row.item)),
        );
    });

    return {
        filter: filter.asReadonly(),
        globalFilterFn,
        setGlobalFilter: (text: string) => filter.update((state) => ({ ...state, global: text })),
        columnFilter: (id: string): unknown => filter().columns[id],
        setColumnFilter: (id: string, value: unknown) =>
            filter.update((state) => ({ ...state, columns: { ...state.columns, [id]: value } })),
        clear: () => filter.set({ global: '', columns: {} }),
    };
});

export type FilteringApi = ReturnType<typeof FILTERING.setup>;

import { describe, expect, it } from '@jest/globals';
import { signal } from '@angular/core';
import { COLUMN_PINNING } from './features/column-pinning.feature';
import { COLUMN_SIZING, DEFAULT_MIN_COLUMN_SIZE } from './features/column-sizing.feature';
import { COLUMN_VISIBILITY } from './features/column-visibility.feature';
import { FILTERING } from './features/filtering.feature';
import { PAGINATION } from './features/pagination.feature';
import { SELECTION } from './features/selection.feature';
import { compareSortValues, SORTING } from './features/sorting.feature';
import { createTable } from './table-core';
import { COLUMN_STAGE, defineStateKey, defineTableFeature, ROW_STAGE } from './table-feature';
import {
    COLUMN_ORDER_STATE,
    COLUMN_SIZING_STATE,
    MANUAL_STATE,
    PAGINATION_STATE,
    ROW_COUNT_STATE,
    SORTING_STATE,
} from './table-state';

interface Person {
    id: number;
    name: string;
    age: number | null;
    city: string;
}

const PEOPLE: Person[] = [
    { id: 1, name: 'Mara', age: 34, city: 'Bern' },
    { id: 2, name: 'Jonas', age: 28, city: 'Zürich' },
    { id: 3, name: 'Alice', age: null, city: 'Basel' },
    { id: 4, name: 'Bruno', age: 51, city: 'Bern' },
    { id: 5, name: 'Chiara', age: 28, city: 'Lugano' },
];

const COLUMNS = [
    { id: 'name', sortable: true, resizable: true, minSize: 80, maxSize: 400 },
    { id: 'age', sortable: true },
    { id: 'city', sortable: true, hideable: false },
];

const table = () => createTable<Person>({ data: PEOPLE, columns: COLUMNS, rowId: (p) => p.id });
const ids = (t: ReturnType<typeof table>) => t.rows().map((row) => row.id);

describe('TableCore', () => {
    it('exposes all rows and columns without features', () => {
        const t = table();
        expect(ids(t)).toEqual([1, 2, 3, 4, 5]);
        expect(t.columns().map((c) => c.id)).toEqual(['name', 'age', 'city']);
    });

    it('keeps state slices per key and creates them with their initial value', () => {
        const t = table();
        expect(t.state(SORTING_STATE)()).toEqual([]);
        expect(t.state(SORTING_STATE)).toBe(t.state(SORTING_STATE));
    });

    it('registers a feature once per name', () => {
        const t = table();
        expect(t.has(SORTING)).toBe(false);
        expect(t.use(SORTING)).toBe(t.use(SORTING));
        expect(t.has(SORTING)).toBe(true);
        expect(t.feature(FILTERING)).toBeUndefined();
    });

    it('orders columns by the column order state', () => {
        const t = table();
        t.state(COLUMN_ORDER_STATE).set(['city', 'name']);
        expect(t.columns().map((c) => c.id)).toEqual(['city', 'name', 'age']);
    });

    it('composes row transforms by stage: filter, sort, paginate', () => {
        const t = table();
        const pagination = t.use(PAGINATION);
        const sorting = t.use(SORTING);
        const filtering = t.use(FILTERING);

        pagination.setPageSize(2);
        sorting.toggle('name');
        filtering.setColumnFilter('city', 'bern');

        expect(ids(t)).toEqual([4, 1]);
        expect(pagination.rowCount()).toBe(2);
    });

    it('runs a custom transform between built-in stages', () => {
        const t = table();
        t.use(SORTING).toggle('name');
        const TOP_TWO = defineTableFeature('topTwo', ({ addRowTransform }) => {
            addRowTransform(ROW_STAGE.sort + 10, (rows) => rows.slice(0, 2));
            return {};
        });
        t.use(TOP_TWO);
        expect(ids(t)).toEqual([3, 4]);
    });

    it('reacts to the data', () => {
        const t = table();
        t.use(SORTING).toggle('name');
        t.data.set([...PEOPLE, { id: 6, name: 'Aaron', age: 1, city: 'Chur' }]);
        expect(ids(t)[0]).toBe(6);
    });
});

describe('SORTING', () => {
    it('cycles a column ascending, descending, unsorted', () => {
        const t = table();
        const sorting = t.use(SORTING);
        sorting.toggle('name');
        expect(ids(t)).toEqual([3, 4, 5, 2, 1]);
        sorting.toggle('name');
        expect(ids(t)).toEqual([1, 2, 5, 4, 3]);
        sorting.toggle('name');
        expect(ids(t)).toEqual([1, 2, 3, 4, 5]);
        expect(sorting.direction('name')).toBeNull();
    });

    it('keeps empty values last in both directions', () => {
        const t = table();
        const sorting = t.use(SORTING);
        sorting.toggle('age');
        expect(ids(t).at(-1)).toBe(3);
        sorting.toggle('age');
        expect(ids(t).at(-1)).toBe(3);
    });

    it('replaces the sort unless multi sort adds a column', () => {
        const t = table();
        const sorting = t.use(SORTING);
        sorting.toggle('age');
        sorting.toggle('name', true);
        expect(sorting.sort()).toEqual([{ id: 'name', direction: 'asc' }]);

        sorting.multi.set(true);
        sorting.set([{ id: 'age', direction: 'asc' }]);
        sorting.toggle('name', true);
        expect(sorting.sort()).toEqual([
            { id: 'age', direction: 'asc' },
            { id: 'name', direction: 'asc' },
        ]);
        expect(sorting.priority('name')).toBe(2);
        // ties on age (28) are broken by name
        expect(ids(t).slice(0, 2)).toEqual([5, 2]);

        sorting.toggle('name', true);
        expect(sorting.sort()[1]).toEqual({ id: 'name', direction: 'desc' });
    });

    it('uses the sort value of the column definition', () => {
        const t = createTable<Person>({
            data: PEOPLE,
            columns: [{ id: 'name', sortValue: (p) => p.name.length }],
            rowId: (p) => p.id,
        });
        t.use(SORTING).toggle('name');
        expect(t.rows()[0].item.name).toBe('Mara');
    });

    it('leaves the order to a data source that sorts itself', () => {
        const t = table();
        t.state(MANUAL_STATE).set({ sorting: true });
        t.use(SORTING).toggle('name');
        expect(ids(t)).toEqual([1, 2, 3, 4, 5]);
    });

    it('compares numbers, dates and text', () => {
        expect(compareSortValues(2, 10)).toBeLessThan(0);
        expect(compareSortValues('item 2', 'item 10')).toBeLessThan(0);
        expect(compareSortValues(new Date(2020, 1, 1), new Date(2019, 1, 1))).toBeGreaterThan(0);
    });
});

describe('FILTERING', () => {
    it('filters globally over all columns, case-insensitive', () => {
        const t = table();
        t.use(FILTERING).setGlobalFilter('BER');
        expect(ids(t)).toEqual([1, 4]);
    });

    it('combines column filters and uses the column filterFn hook', () => {
        const t = createTable<Person>({
            data: PEOPLE,
            columns: [{ id: 'age', filterFn: (p, min) => (p.age ?? 0) >= Number(min) }, { id: 'city' }],
            rowId: (p) => p.id,
        });
        const filtering = t.use(FILTERING);
        filtering.setColumnFilter('age', 30);
        expect(ids(t)).toEqual([1, 4]);
        filtering.setColumnFilter('city', 'bern');
        filtering.setColumnFilter('age', 40);
        expect(ids(t)).toEqual([4]);
        filtering.clear();
        expect(ids(t)).toHaveLength(5);
    });

    it('accepts a custom global filter', () => {
        const t = table();
        const filtering = t.use(FILTERING);
        filtering.globalFilterFn.set((item, search) => (item as Person).name.startsWith(search));
        filtering.setGlobalFilter('B');
        expect(ids(t)).toEqual([4]);
    });
});

describe('PAGINATION', () => {
    it('pages the rows and keeps the page within range', () => {
        const t = table();
        const pagination = t.use(PAGINATION);
        pagination.setPageSize(2);
        expect(pagination.pageCount()).toBe(3);
        pagination.setPage(2);
        expect(ids(t)).toEqual([5]);
        expect(pagination.canNext()).toBe(false);
        expect([pagination.firstRowIndex(), pagination.lastRowIndex()]).toEqual([4, 4]);

        t.use(FILTERING).setGlobalFilter('bern');
        expect(pagination.pageIndex()).toBe(0);
        expect(ids(t)).toEqual([1, 4]);
    });

    it('keeps the first row of the page when the page size changes', () => {
        const t = table();
        const pagination = t.use(PAGINATION);
        pagination.setPageSize(2);
        pagination.setPage(1);
        pagination.setPageSize(3);
        expect(pagination.pageIndex()).toBe(0);
        expect(t.state(PAGINATION_STATE)()).toEqual({ pageIndex: 0, pageSize: 3 });
    });

    it('uses the row count of a data source that pages itself', () => {
        const t = table();
        t.state(MANUAL_STATE).set({ pagination: true });
        t.state(ROW_COUNT_STATE).set(42);
        const pagination = t.use(PAGINATION);
        pagination.setPageSize(10);
        expect(pagination.pageCount()).toBe(5);
        expect(ids(t)).toHaveLength(5);
    });
});

describe('SELECTION', () => {
    it('selects a single row', () => {
        const t = table();
        const selection = t.use(SELECTION);
        selection.mode.set('single');
        selection.toggle(PEOPLE[0]);
        selection.toggle(PEOPLE[1]);
        expect(selection.selected()).toEqual([PEOPLE[1]]);
    });

    it('selects all, reports indeterminate and compares by key', () => {
        const t = table();
        const selection = t.use(SELECTION);
        selection.comparisonKey.set((p) => (p as Person).id);
        selection.select({ ...PEOPLE[0] });
        expect(selection.isSelected(PEOPLE[0])).toBe(true);
        expect(selection.someSelected()).toBe(true);

        selection.selectAll();
        expect(selection.allSelected()).toBe(true);
        expect(selection.selected()).toHaveLength(5);

        selection.deselectAll();
        expect(selection.selected()).toEqual([]);
    });

    it('acts on filtered rows and keeps the selection of hidden rows', () => {
        const t = table();
        const selection = t.use(SELECTION);
        selection.select(PEOPLE[1]);
        t.use(FILTERING).setGlobalFilter('bern');
        selection.selectAll();
        expect(selection.selected()).toEqual([PEOPLE[1], PEOPLE[0], PEOPLE[3]]);
        selection.deselectAll();
        expect(selection.selected()).toEqual([PEOPLE[1]]);
    });
});

describe('COLUMN_SIZING', () => {
    it('sets clamped pixel widths and falls back to the defined size', () => {
        const t = createTable<Person>({ columns: [...COLUMNS, { id: 'x', size: '1fr' }] });
        const sizing = t.use(COLUMN_SIZING);
        expect(sizing.cssSize('x')).toBe('1fr');
        expect(sizing.cssSize('age')).toBe('auto');
        expect(sizing.setSize('name', 20)).toBe(80);
        expect(sizing.setSize('name', 1000)).toBe(400);
        expect(sizing.setSize('age', 10)).toBe(DEFAULT_MIN_COLUMN_SIZE);
        expect(sizing.cssSize('name')).toBe('400px');
        sizing.reset('name');
        expect(t.state(COLUMN_SIZING_STATE)()).toEqual({ age: DEFAULT_MIN_COLUMN_SIZE });
    });
});

describe('COLUMN_VISIBILITY', () => {
    it('hides columns and lists the hideable ones', () => {
        const t = table();
        const visibility = t.use(COLUMN_VISIBILITY);
        visibility.toggle('age');
        expect(t.columns().map((c) => c.id)).toEqual(['name', 'city']);
        expect(visibility.hideableColumns().map((c) => c.id)).toEqual(['name', 'age']);
        visibility.showAll();
        expect(t.columns()).toHaveLength(3);
    });
});

describe('COLUMN_PINNING', () => {
    it('moves pinned columns to their edge, state over definition', () => {
        const t = createTable<Person>({ columns: [{ id: 'a' }, { id: 'b', pinned: 'start' }, { id: 'c' }] });
        const pinning = t.use(COLUMN_PINNING);
        expect(t.columns().map((c) => c.id)).toEqual(['b', 'a', 'c']);
        pinning.pin('a', 'end');
        pinning.pin('b', null);
        expect(t.columns().map((c) => `${c.id}:${c.pinned}`)).toEqual(['b:null', 'c:null', 'a:end']);
    });

    it('composes with visibility through the column pipeline', () => {
        const t = createTable<Person>({ columns: [{ id: 'a' }, { id: 'b', pinned: 'end' }, { id: 'c' }] });
        t.use(COLUMN_PINNING);
        t.use(COLUMN_VISIBILITY).setVisible('a', false);
        expect(t.columns().map((c) => c.id)).toEqual(['c', 'b']);
    });
});

describe('custom feature contract', () => {
    const EXPANDED_STATE = defineStateKey<readonly unknown[]>('expanded', () => []);
    const EXPANSION = defineTableFeature('expansion', ({ table: t }) => {
        const expanded = t.state(EXPANDED_STATE);
        return {
            isExpanded: (id: unknown) => expanded().includes(id),
            toggle: (id: unknown) =>
                expanded.update((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id])),
        };
    });

    it('adds state and commands without touching the core', () => {
        const t = table();
        const expansion = t.use(EXPANSION);
        expansion.toggle(2);
        expect(expansion.isExpanded(2)).toBe(true);
        expect(t.state(EXPANDED_STATE)()).toEqual([2]);
    });

    it('can add a column transform (e.g. reordering)', () => {
        const order = signal<string[]>(['city', 'age', 'name']);
        const REVERSE = defineTableFeature('reorder', ({ addColumnTransform }) => {
            addColumnTransform(COLUMN_STAGE.visibility - 50, (columns) =>
                order().map((id) => columns.find((c) => c.id === id)!),
            );
            return { order };
        });
        const t = table();
        t.use(REVERSE);
        expect(t.columns().map((c) => c.id)).toEqual(['city', 'age', 'name']);
        order.set(['name', 'city', 'age']);
        expect(t.columns().map((c) => c.id)).toEqual(['name', 'city', 'age']);
    });
});

import { computed, signal } from '@angular/core';
import { defineTableFeature, ROW_STAGE } from '../table-feature';
import { SELECTION_STATE } from '../table-state';

export type TableSelectionMode = 'single' | 'multi';

/**
 * Row selection (`SELECTION_STATE` holds the selected items). Items are compared by `comparisonKey`, so a selection
 * survives reloads that create new objects. "Select all" acts on the rows before pagination, i.e. all filtered rows
 * (with a data source that pages itself: the loaded page).
 */
export const SELECTION = defineTableFeature('selection', ({ table }) => {
    const selected = table.state(SELECTION_STATE);
    const mode = signal<TableSelectionMode>('multi');
    const comparisonKey = signal<(item: unknown) => unknown>((item) => item);
    const selectableRows = table.rowsBefore(ROW_STAGE.paginate);

    const selectedKeys = computed(() => {
        const key = comparisonKey();
        return new Set(selected().map((item) => key(item)));
    });
    const isSelected = (item: unknown) => selectedKeys().has(comparisonKey()(item));

    const selectedCount = computed(() => {
        const key = comparisonKey();
        const keys = selectedKeys();
        return selectableRows().filter((row) => keys.has(key(row.item))).length;
    });
    const allSelected = computed(() => selectableRows().length > 0 && selectedCount() === selectableRows().length);
    const someSelected = computed(() => selectedCount() > 0 && !allSelected());

    const select = (item: unknown) => {
        if (isSelected(item)) return;
        selected.set(mode() === 'single' ? [item] : [...selected(), item]);
    };
    const deselect = (item: unknown) => {
        const key = comparisonKey();
        const target = key(item);
        selected.set(selected().filter((s) => key(s) !== target));
    };

    return {
        mode,
        comparisonKey,
        selected: selected.asReadonly(),
        isSelected,
        allSelected,
        /** Some but not all rows are selected (indeterminate "select all") */
        someSelected,
        select,
        deselect,
        toggle: (item: unknown) => (isSelected(item) ? deselect(item) : select(item)),
        selectAll: () => {
            if (mode() !== 'multi') return;
            const key = comparisonKey();
            const keys = selectedKeys();
            const added = selectableRows()
                .map((row) => row.item)
                .filter((item) => !keys.has(key(item)));
            selected.set([...selected(), ...added]);
        },
        /** Deselects the selectable rows (selected items that are filtered out stay selected) */
        deselectAll: () => {
            const key = comparisonKey();
            const rowKeys = new Set(selectableRows().map((row) => key(row.item)));
            selected.set(selected().filter((item) => !rowKeys.has(key(item))));
        },
        clear: () => selected.set([]),
    };
});

export type SelectionApi = ReturnType<typeof SELECTION.setup>;

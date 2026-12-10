import { computed } from '@angular/core';
import { defineTableFeature, ROW_STAGE } from '../table-feature';
import { PAGINATION_STATE, ROW_COUNT_STATE } from '../table-state';

/**
 * Pages the rows at `ROW_STAGE.paginate` (`PAGINATION_STATE`). A data source that pages itself sets
 * `MANUAL_STATE.pagination` and the total in `ROW_COUNT_STATE`; the feature then only keeps the state.
 */
export const PAGINATION = defineTableFeature('pagination', ({ table, addRowTransform }) => {
    const state = table.state(PAGINATION_STATE);
    const rowCountOverride = table.state(ROW_COUNT_STATE);
    const rowsBefore = table.rowsBefore(ROW_STAGE.paginate);

    const pageSize = computed(() => Math.max(0, state().pageSize));
    /** Rows across all pages */
    const rowCount = computed(() => rowCountOverride() ?? rowsBefore().length);
    const pageCount = computed(() => {
        const size = pageSize();
        return size > 0 ? Math.max(1, Math.ceil(rowCount() / size)) : 1;
    });
    /** Current page (0-based), kept within the pages when the row count shrinks */
    const pageIndex = computed(() => Math.min(Math.max(0, state().pageIndex), pageCount() - 1));

    addRowTransform(ROW_STAGE.paginate, (rows) => {
        const size = pageSize();
        if (!size || table.isManual('pagination')) return rows;
        const start = pageIndex() * size;
        return rows.slice(start, start + size);
    });

    const setPage = (index: number) =>
        state.update((s) => ({ ...s, pageIndex: Math.min(Math.max(0, index), pageCount() - 1) }));

    return {
        pageIndex,
        pageSize,
        pageCount,
        rowCount,
        /** Index of the first row of the page in all rows, -1 if there are none */
        firstRowIndex: computed(() => (rowCount() === 0 ? -1 : pageSize() ? pageIndex() * pageSize() : 0)),
        /** Index of the last row of the page in all rows, -1 if there are none */
        lastRowIndex: computed(() =>
            rowCount() === 0
                ? -1
                : pageSize()
                  ? Math.min((pageIndex() + 1) * pageSize(), rowCount()) - 1
                  : rowCount() - 1,
        ),
        canPrevious: computed(() => pageIndex() > 0),
        canNext: computed(() => pageIndex() < pageCount() - 1),
        setPage,
        previous: () => setPage(pageIndex() - 1),
        next: () => setPage(pageIndex() + 1),
        /** Changes the page size and keeps the first row of the current page visible */
        setPageSize: (size: number) =>
            state.update((s) => {
                const first = s.pageSize ? Math.min(s.pageIndex, pageCount() - 1) * s.pageSize : 0;
                return { pageSize: size, pageIndex: size > 0 ? Math.floor(first / size) : 0 };
            }),
    };
});

export type PaginationApi = ReturnType<typeof PAGINATION.setup>;

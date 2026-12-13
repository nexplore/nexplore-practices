import { COLUMN_STAGE, defineTableFeature } from '../table-feature';
import { COLUMN_PINNING_STATE } from '../table-state';

/**
 * Pins columns to the start or end (`COLUMN_PINNING_STATE`, falling back to the column's `pinned`). Pinned columns
 * move to their edge at `COLUMN_STAGE.pinning`; layouts make them sticky.
 */
export const COLUMN_PINNING = defineTableFeature('columnPinning', ({ table, addColumnTransform }) => {
    const pinning = table.state(COLUMN_PINNING_STATE);

    addColumnTransform(COLUMN_STAGE.pinning, (columns) => [
        ...columns.filter((column) => column.pinned === 'start'),
        ...columns.filter((column) => !column.pinned),
        ...columns.filter((column) => column.pinned === 'end'),
    ]);

    return {
        pinning: pinning.asReadonly(),
        pinned: (id: string) => table.orderedColumns().find((column) => column.id === id)?.pinned ?? null,
        pin: (id: string, side: 'start' | 'end' | null) => pinning.update((p) => ({ ...p, [id]: side })),
    };
});

export type ColumnPinningApi = ReturnType<typeof COLUMN_PINNING.setup>;

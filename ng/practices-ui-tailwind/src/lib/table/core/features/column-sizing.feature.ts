import { defineTableFeature } from '../table-feature';
import { COLUMN_SIZING_STATE } from '../table-state';

/** Smallest width a resize sets when the column defines no `minSize` */
export const DEFAULT_MIN_COLUMN_SIZE = 48;

/**
 * Column widths set by resizing (`COLUMN_SIZING_STATE`, pixels by column id). A resized column uses its pixel width,
 * the others their defined `size`. Layouts turn `cssSize` into grid tracks or `<col>` widths.
 */
export const COLUMN_SIZING = defineTableFeature('columnSizing', ({ table }) => {
    const sizes = table.state(COLUMN_SIZING_STATE);

    const clamp = (id: string, px: number) => {
        const def = table.columnDef(id);
        const min = def?.minSize ?? DEFAULT_MIN_COLUMN_SIZE;
        const max = def?.maxSize ?? Number.POSITIVE_INFINITY;
        return Math.round(Math.min(Math.max(px, min), max));
    };

    return {
        sizes: sizes.asReadonly(),
        /** Width set by resizing, `undefined` if the column was not resized */
        size: (id: string): number | undefined => sizes()[id],
        /** CSS size of the column: the resized width or the defined size (default `auto`) */
        cssSize: (id: string): string => {
            const px = sizes()[id];
            return px !== undefined ? `${px}px` : (table.columnDef(id)?.size ?? 'auto');
        },
        minSize: (id: string) => table.columnDef(id)?.minSize ?? DEFAULT_MIN_COLUMN_SIZE,
        maxSize: (id: string) => table.columnDef(id)?.maxSize,
        isResizable: (id: string) => !!table.columnDef(id)?.resizable,
        /** Sets the width (clamped to min/max) and returns the width that was set */
        setSize: (id: string, px: number) => {
            const value = clamp(id, px);
            sizes.update((s) => ({ ...s, [id]: value }));
            return value;
        },
        /** Back to the defined size */
        reset: (id: string) =>
            sizes.update((s) => {
                const rest = { ...s };
                delete rest[id];
                return rest;
            }),
        resetAll: () => sizes.set({}),
    };
});

export type ColumnSizingApi = ReturnType<typeof COLUMN_SIZING.setup>;

import { COLUMN_STAGE, defineTableFeature, TableColumnModel } from '../table-feature';
import { COLUMN_VISIBILITY_STATE } from '../table-state';

/** Shows and hides columns (`COLUMN_VISIBILITY_STATE`); hidden columns are removed at `COLUMN_STAGE.visibility`. */
export const COLUMN_VISIBILITY = defineTableFeature('columnVisibility', ({ table, addColumnTransform }) => {
    const visibility = table.state(COLUMN_VISIBILITY_STATE);
    const isVisible = (id: string) => visibility()[id] !== false;

    addColumnTransform(COLUMN_STAGE.visibility, (columns) => columns.filter((column) => isVisible(column.id)));

    return {
        visibility: visibility.asReadonly(),
        isVisible,
        /** Columns the user may show or hide (`hideable` is not `false`), in display order */
        hideableColumns: (): readonly TableColumnModel[] =>
            (table.orderedColumns() as readonly TableColumnModel[]).filter((column) => column.def.hideable !== false),
        setVisible: (id: string, visible: boolean) => visibility.update((v) => ({ ...v, [id]: visible })),
        toggle: (id: string) => visibility.update((v) => ({ ...v, [id]: !isVisible(id) })),
        showAll: () => visibility.set({}),
    };
});

export type ColumnVisibilityApi = ReturnType<typeof COLUMN_VISIBILITY.setup>;

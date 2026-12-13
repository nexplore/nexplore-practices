export type PuiSelectionMode = 'disabled' | 'single' | 'multi';

/**
 * Emitted by `selectAllIndeterminate` when the user toggles individual items
 * after all items were selected or deselected.
 */
export type PuiSelectAllIndeterminateEvent<T = unknown> = {
    /** All items have been selected, except the given ones. */
    allSelectedExcept?: T[];
    /** All items have been deselected, except the given ones. */
    allDeselectedExcept?: T[];
};

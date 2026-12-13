import { InjectionToken } from '@angular/core';

export type SelectionConfig = {
    /**
     * Applies to `PuiSelectionDirective`.
     * Returns the key used to compare items for selection, which is especially important
     * when data is reloaded and new object references are created.
     *
     * Can be overridden per instance with the `selectionComparisonKey` input.
     */
    defaultSelectionComparisonKey: (item: unknown) => unknown;
};

export const SELECTION_CONFIG = new InjectionToken<SelectionConfig>('SelectionConfig');

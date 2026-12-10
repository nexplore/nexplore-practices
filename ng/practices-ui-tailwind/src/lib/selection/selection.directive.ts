import {
    computed,
    contentChildren,
    Directive,
    forwardRef,
    inject,
    input,
    linkedSignal,
    model,
    output,
} from '@angular/core';
import { PuiSelectionMode } from './types';

function toSelectionArray<T>(value: T | T[] | null | undefined): T[] {
    return value instanceof Array ? value : value == null ? [] : [value];
}

/**
 * Manages the selection of the selectable elements (`puiSelectable`) within the host.
 *
 * ```html
 * <table puiTable selectionMode="multi" [(selectedItems)]="selected">...</table>
 * <ul puiSelection selectionMode="single" [(selectedItem)]="selected">
 *     <li puiSelectable [selectable]="item">...</li>
 * </ul>
 * ```
 */
@Directive({
    selector:
        '[puiSelection], table[puiTable][selectionMode], table[puiTable][selectedItem], table[puiTable][selectedItems]',
})
export class PuiSelectionDirective<T = unknown> {
    /** The selected item (single selection mode). Supports two-way binding `[(selectedItem)]`. */
    readonly selectedItem = model<T | null | undefined>(undefined);

    /** The selected items (multi selection mode). Supports two-way binding `[(selectedItems)]`. */
    readonly selectedItems = model<T[] | null | undefined>(undefined);

    readonly selectionMode = input<PuiSelectionMode | undefined>(undefined);

    /** Emits when all items are selected or deselected (e.g. by the select all checkbox of the table) */
    readonly selectAll = output<boolean>();

    /** The selection mode currently in effect */
    readonly currentSelectionMode = computed<PuiSelectionMode>(() => this.selectionMode() ?? 'single');

    /** The current selection, derived from whichever of `selectedItem` or `selectedItems` changed last */
    readonly selection = linkedSignal<{ item: T | null | undefined; items: T[] | null | undefined }, T[]>({
        source: () => ({ item: this.selectedItem(), items: this.selectedItems() }),
        computation: (source, previous) => {
            if (!previous) {
                return source.items != null ? toSelectionArray(source.items) : toSelectionArray(source.item);
            }

            if (source.items !== previous.source.items) {
                return toSelectionArray(source.items);
            }

            if (source.item !== previous.source.item) {
                return toSelectionArray(source.item);
            }

            return previous.value;
        },
    });

    private readonly _selectables = contentChildren<PuiSelectableDirective<T>>(
        forwardRef(() => PuiSelectableDirective),
        { descendants: true },
    );

    /** Whether all selectable elements are selected */
    readonly allSelected = computed(() => {
        const selectables = this._selectables().filter((s) => !!s.currentSelectable());
        return selectables.length > 0 && selectables.every((s) => s.isSelected());
    });

    /** Whether some (but not all) selectable elements are selected */
    readonly someSelected = computed(() => {
        const selectables = this._selectables().filter((s) => !!s.currentSelectable());
        const selectedCount = selectables.filter((s) => s.isSelected()).length;
        return selectedCount > 0 && selectedCount < selectables.length;
    });

    /** Selects or deselects all selectable elements */
    toggleAll(selected: boolean) {
        const models = this._selectables()
            .filter((s) => !!s.currentSelectable())
            .map((s) => s.selectableModel());
        const selection = this.selection();
        const newSelection = selected
            ? [...selection, ...models.filter((m) => !selection.includes(m))]
            : selection.filter((m) => !models.includes(m));

        this._setSelection(newSelection, newSelection[0]);
        this.selectAll.emit(selected);
    }

    toggle(item: T, requestSelect?: boolean) {
        switch (this.currentSelectionMode()) {
            case 'single': {
                requestSelect = requestSelect ?? this.selection()[0] !== item;
                this._setSelection(requestSelect ? [item] : [], requestSelect ? item : null);
                break;
            }
            case 'multi': {
                const selection = this.selection();
                const isSelected = selection.includes(item);
                const select = requestSelect ?? !isSelected;
                if (select !== isSelected) {
                    const newSelection = select ? [...selection, item] : selection.filter((s) => s !== item);
                    this._setSelection(newSelection, newSelection[0]);
                }
                break;
            }
        }
    }

    private _setSelection(selection: T[], selectedItem: T | null | undefined) {
        this.selectedItem.set(selectedItem);
        this.selectedItems.set(selection);
    }
}

/**
 * Marks an element as selectable within a `puiSelection` host.
 * The `selectable` input is either the model which is added to the selection, or a boolean.
 */
@Directive({
    selector: '[puiSelectable], tr[puiTableRow][selectable]',
})
export class PuiSelectableDirective<T = unknown> {
    private readonly _selection = inject<PuiSelectionDirective<T>>(PuiSelectionDirective);

    readonly selectable = input<boolean | T | undefined>(undefined);

    /** The selectable value currently in effect: `true` or the model to select */
    readonly currentSelectable = computed<boolean | T>(() => this.selectable() ?? false);

    // Fallback used when no model is assigned to the `selectable` binding
    private readonly _fallbackModel = {} as T;

    /** The model which is added to the selection */
    readonly selectableModel = computed<T>(() => {
        const selectable = this.currentSelectable();
        return selectable === true ? this._fallbackModel : (selectable as T);
    });

    readonly isSelected = computed(
        () => !!this.currentSelectable() && this._selection.selection().includes(this.selectableModel()),
    );

    readonly selectionMode = this._selection.currentSelectionMode;

    toggle(select?: boolean) {
        this._selection.toggle(this.selectableModel(), select);
    }
}

import { computed, DestroyRef, Directive, inject, input, linkedSignal, model, output } from '@angular/core';
import { outputToObservable, toObservable } from '@angular/core/rxjs-interop';
import { distinctUntilChanged } from 'rxjs';
import { PuiSelectionMode } from './types';

function toSelectionArray<T>(value: T | T[] | null | undefined): T[] {
    return value instanceof Array ? value : value == null ? [] : [value];
}

@Directive({
    selector: '[puiSelectionMode], pui-table[selectionMode], pui-table[selectedItem], pui-table[selectedItems]',
    standalone: true,
})
export class PuiSelectionDirective<T = unknown> {
    /** The selected item (single selection mode). Supports two-way binding `[(selectedItem)]`. */
    readonly selectedItem = model<T | null | undefined>(undefined);

    /** The selected items (multi selection mode). Supports two-way binding `[(selectedItems)]`. */
    readonly selectedItems = model<T[] | null | undefined>(undefined);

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

    readonly selectedItem$ = toObservable(computed(() => this.selection()[0]));

    readonly selectedItems$ = toObservable(this.selection);

    readonly puiSelectionMode = input<PuiSelectionMode | undefined>(undefined);

    readonly selectionMode = input<PuiSelectionMode | undefined>(undefined);

    /** The selection mode currently in effect */
    readonly currentSelectionMode = computed<PuiSelectionMode>(
        () => this.selectionMode() ?? this.puiSelectionMode() ?? 'single',
    );

    readonly selectionMode$ = toObservable(this.currentSelectionMode);

    readonly selectionChange = output<unknown>();

    readonly puiSelectionChange = output<unknown>();

    readonly selectAll = output<boolean>();

    readonly selectAll$ = outputToObservable(this.selectAll);

    toggleAll(selected: boolean) {
        this.selectAll.emit(selected);
    }

    toggle(item: T, requestSelect?: boolean) {
        switch (this.currentSelectionMode()) {
            case 'single': {
                requestSelect = requestSelect == null ? this.selection()[0] !== item : requestSelect;
                this._setSelection(requestSelect ? [item] : [], requestSelect ? item : null);
                break;
            }
            case 'multi': {
                let selection = this.selection();
                const existingIndex = selection.indexOf(item);
                if (existingIndex !== -1) {
                    if (requestSelect === false) {
                        const newSelection = [...selection];
                        newSelection.splice(existingIndex, 1);
                        selection = newSelection;
                    }
                } else if (requestSelect !== false) {
                    selection = [...selection, item];
                }

                this._setSelection(selection, selection[0]);
                break;
            }
        }
    }

    private _setSelection(selection: T[], selectedItem: T | null | undefined) {
        this.selectedItem.set(selectedItem);
        this.selectedItems.set(selection);
    }
}

@Directive({
    selector: '[puiSelectable], pui-table-row[selectable]',
    standalone: true,
})
export class PuiSelectableDirective<T = unknown> {
    private _selection = inject<PuiSelectionDirective<T>>(PuiSelectionDirective);

    readonly puiSelectable = input<boolean | T | undefined>(undefined);

    readonly selectable = input<boolean | T | undefined>(undefined);

    /** The selectable value currently in effect: `true` or the model to select */
    readonly currentSelectable = computed<boolean | T>(() => {
        const selectable = this.selectable();
        if (selectable !== undefined) {
            return selectable;
        }
        return this.puiSelectable() ?? false;
    });

    readonly selectable$ = toObservable(this.currentSelectable);

    // Fallback used when no model is assigned to the `selectable` binding
    private _fallbackModel = {} as T;

    /** The model which is added to the selection */
    readonly selectableModel = computed<T>(() => {
        const selectable = this.currentSelectable();
        return selectable === true ? this._fallbackModel : (selectable as T);
    });

    readonly isSelected = computed(
        () => !!this.currentSelectable() && this._selection.selection().includes(this.selectableModel()),
    );

    readonly selected$ = toObservable(this.isSelected).pipe(distinctUntilChanged());

    readonly selectionMode$ = this._selection.selectionMode$;

    get selectionMode(): PuiSelectionMode {
        return this._selection.currentSelectionMode();
    }

    constructor() {
        const subscription = this._selection.selectAll.subscribe((selectAll) => {
            this.toggle(selectAll);
        });
        inject(DestroyRef).onDestroy(() => subscription.unsubscribe());
    }

    toggle(select?: boolean) {
        this._selection.toggle(this.selectableModel(), select);
    }
}

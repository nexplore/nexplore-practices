import {
    booleanAttribute,
    computed,
    contentChildren,
    Directive,
    effect,
    forwardRef,
    inject,
    input,
    linkedSignal,
    model,
    output,
    signal,
    untracked,
} from '@angular/core';
import { SELECTION_CONFIG } from './selection.config';
import { PuiSelectAllIndeterminateEvent, PuiSelectionMode } from './types';

function toSelectionArray<T>(value: T | T[] | null | undefined): T[] {
    return value instanceof Array ? value : value == null ? [] : [value];
}

let nextSelectableId = 0;

/**
 * Manages the selection of the selectable elements (`puiSelectable`) within the host.
 *
 * ```html
 * <table puiTable selectionMode="multi" selectionComparisonKey="id" [(selectedItems)]="selected">...</table>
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
    private readonly _config = inject(SELECTION_CONFIG, { optional: true });

    /** The selected item (single selection mode). Supports two-way binding `[(selectedItem)]`. */
    readonly selectedItem = model<T | null | undefined>(undefined);

    /** The selected items (multi selection mode). Supports two-way binding `[(selectedItems)]`. */
    readonly selectedItems = model<T[] | null | undefined>(undefined);

    readonly selectionMode = input<PuiSelectionMode | undefined>(undefined);

    /**
     * Key or function used to compare items for selection (e.g. `'id'` or `(item) => item?.id ?? item`).
     * Defaults to `SELECTION_CONFIG.defaultSelectionComparisonKey` or reference equality.
     */
    readonly selectionComparisonKey = input<string | ((item: unknown) => unknown) | undefined>(undefined);

    /**
     * Programmatic select-all state (`true` selects all items, `false` deselects all items).
     */
    readonly selectAll = input<boolean | null | undefined>(undefined);

    /** Emits when the user selects or deselects all items. */
    readonly selectAllChange = output<boolean>();

    /** Emits when individual items are toggled after all items were (de-)selected. */
    readonly selectAllIndeterminate = output<PuiSelectAllIndeterminateEvent<T>>();

    /** The selection mode currently in effect. */
    readonly currentSelectionMode = computed<PuiSelectionMode>(() => this.selectionMode() ?? 'single');

    /** Internal select-all state (updated by `[selectAll]` input or `toggleAll()`). */
    readonly selectAllState = linkedSignal<boolean | null>(() => this.selectAll() ?? null);

    private readonly _allSelectedExcept = signal<T[]>([]);

    /** The current selection, derived from whichever of `selectedItem` or `selectedItems` changed last. */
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

    /** Whether all selectable elements are selected. */
    readonly allSelected = computed(() => {
        const selectables = this._selectables().filter((s) => !!s.currentSelectable());
        if (selectables.length === 0) {
            return this.selectAllState() === true && this._allSelectedExcept().length === 0;
        }
        return selectables.every((s) => s.isSelected());
    });

    /** Whether some (but not all) selectable elements are selected. */
    readonly someSelected = computed(() => {
        const selectables = this._selectables().filter((s) => !!s.currentSelectable());
        if (selectables.length === 0) {
            return this.selectAllState() === true && this._allSelectedExcept().length > 0;
        }
        const selectedCount = selectables.filter((s) => s.isSelected()).length;
        return selectedCount > 0 && selectedCount < selectables.length;
    });

    constructor() {
        // React to programmatic [selectAll] input changes
        let initializedSelectAll = false;
        effect(() => {
            const value = this.selectAll();
            if (!initializedSelectAll) {
                initializedSelectAll = true;
                if (value == null) {
                    return;
                }
            }
            if (value == null) {
                return;
            }
            untracked(() => this._applySelectAll(value, false));
        });

        // Keep visible selectables synced into selectedItems while selectAllState is true (e.g. after paging/reload)
        effect(() => {
            const isAll = this.selectAllState() === true;
            const mode = this.currentSelectionMode();
            const selectables = this._selectables();
            if (!isAll || mode !== 'multi') {
                return;
            }
            untracked(() => {
                const current = this.selection();
                const excepted = this._allSelectedExcept();
                const toAdd: T[] = [];
                for (const s of selectables) {
                    if (!s.currentSelectable()) {
                        continue;
                    }
                    const model = s.getSelectableModel();
                    if (this._findIndexIn(model, excepted) === -1 && this._findIndexIn(model, current) === -1) {
                        toAdd.push(model);
                    }
                }
                if (toAdd.length > 0) {
                    const next = [...current, ...toAdd];
                    this._setSelection(next, next[0] ?? null);
                }
            });
        });
    }

    /** Returns the comparison key for an item using `selectionComparisonKey`, `SELECTION_CONFIG`, or identity. */
    getSelectionComparisonKey(item: unknown): unknown {
        const keySpec = this.selectionComparisonKey() ?? this._config?.defaultSelectionComparisonKey;
        if (typeof keySpec === 'function') {
            return keySpec(item);
        }
        if (typeof keySpec === 'string') {
            return item != null && typeof item === 'object'
                ? ((item as Record<string, unknown>)[keySpec] ?? item)
                : item;
        }
        return item;
    }

    /** Returns the index of `item` in the current selection (matched via comparison key), or `-1`. */
    findItemIndex(item: unknown): number {
        return this._findIndexIn(item, this.selection());
    }

    /** Whether `item` is present in the current selection (matched via comparison key). */
    hasSelectedItem(item: unknown): boolean {
        return this.findItemIndex(item) !== -1;
    }

    /** Whether `item` is currently considered selected (accounting for `selectAllState` and exceptions). */
    isItemSelected(item: T): boolean {
        if (this.currentSelectionMode() === 'disabled') {
            return false;
        }
        if (this.selectAllState() === true && this.currentSelectionMode() === 'multi') {
            return this._findIndexIn(item, this._allSelectedExcept()) === -1;
        }
        return this.hasSelectedItem(item);
    }

    /** Selects or deselects all selectable elements. */
    toggleAll(selected: boolean) {
        if (this.currentSelectionMode() === 'disabled') {
            return;
        }
        this._applySelectAll(selected, true);
    }

    /** Toggles selection of a single item. */
    toggle(item: T, requestSelect?: boolean) {
        const mode = this.currentSelectionMode();
        if (mode === 'disabled') {
            return;
        }

        switch (mode) {
            case 'single': {
                const isSelected = this.hasSelectedItem(item);
                const select = requestSelect ?? !isSelected;
                this._setSelection(select ? [item] : [], select ? item : null);
                break;
            }
            case 'multi': {
                const currentlySelected = this.isItemSelected(item);
                const select = requestSelect ?? !currentlySelected;
                if (select === currentlySelected) {
                    return;
                }

                const selection = this.selection();
                const existingIndex = this._findIndexIn(item, selection);
                let newSelection: T[];
                if (select) {
                    newSelection = existingIndex === -1 ? [...selection, item] : selection;
                } else {
                    newSelection =
                        existingIndex === -1 ? selection : selection.filter((_, idx) => idx !== existingIndex);
                }

                this._setSelection(newSelection, newSelection[0] ?? null);

                const selectAll = this.selectAllState();
                if (selectAll === true) {
                    const prevExcept = this._allSelectedExcept();
                    const exceptIndex = this._findIndexIn(item, prevExcept);
                    const nextExcept = select
                        ? prevExcept.filter((_, idx) => idx !== exceptIndex)
                        : exceptIndex === -1
                          ? [...prevExcept, item]
                          : prevExcept;
                    this._allSelectedExcept.set(nextExcept);
                    if (nextExcept.length > 0) {
                        this.selectAllIndeterminate.emit({ allSelectedExcept: nextExcept });
                    }
                } else if (selectAll === false) {
                    if (newSelection.length > 0) {
                        this.selectAllIndeterminate.emit({ allDeselectedExcept: newSelection });
                    }
                }
                break;
            }
        }
    }

    private _applySelectAll(selected: boolean, emitEvent: boolean) {
        this._allSelectedExcept.set([]);
        this.selectAllState.set(selected);

        if (selected) {
            const models = this._selectables()
                .filter((s) => !!s.currentSelectable())
                .map((s) => s.getSelectableModel());
            const selection = this.selection();
            const added = models.filter((m) => this._findIndexIn(m, selection) === -1);
            const newSelection = [...selection, ...added];
            this._setSelection(newSelection, newSelection[0] ?? null);
        } else {
            this._setSelection([], null);
        }

        if (emitEvent) {
            this.selectAllChange.emit(selected);
        }
    }

    private _findIndexIn(item: unknown, list: readonly unknown[]): number {
        const itemKey = this.getSelectionComparisonKey(item);
        return list.findIndex((candidate) => this.getSelectionComparisonKey(candidate) === itemKey);
    }

    private _setSelection(selection: T[], selectedItem: T | null | undefined) {
        this.selectedItem.set(selectedItem);
        this.selectedItems.set(selection);
    }
}

/**
 * Marks an element as selectable within a `puiSelection` host.
 * Exposes `aria-selected` and focusability (`tabindex="0"` unless `nonFocusable` is set).
 */
@Directive({
    selector: '[puiSelectable], tr[puiTableRow][selectable]',
    host: {
        '[attr.aria-selected]': "currentSelectable() ? (isSelected() ? 'true' : 'false') : null",
        '[attr.tabindex]': 'effectiveTabIndex()',
    },
})
export class PuiSelectableDirective<T = unknown> {
    private readonly _selection = inject<PuiSelectionDirective<T>>(PuiSelectionDirective);
    private readonly _defaultNonFocusable = signal(false);

    readonly selectable = input<boolean | T | undefined>(undefined);

    /** If `true`, the selectable element is not focusable (no `tabindex` is added). */
    readonly nonFocusable = input<boolean | undefined, unknown>(undefined, {
        transform: (value: unknown) => (value === undefined ? undefined : booleanAttribute(value)),
    });

    /** Optional custom tabindex; if set to a value other than `'0'`, it is preserved. */
    readonly tabindex = input<string | number | null | undefined>(undefined);

    /** Emits when the selected state of this item changes. */
    readonly isSelectedChange = output<boolean>();

    /** The selectable value currently in effect: `true` or the model to select. */
    readonly currentSelectable = computed<boolean | T>(() => this.selectable() ?? false);

    // Fallback used when no model is assigned to the `selectable` binding
    private readonly _fallbackModel = ('_selectable-global-id-' + nextSelectableId++) as unknown as T;

    /** The model which is added to the selection. */
    readonly selectableModel = computed<T>(() => {
        const selectable = this.currentSelectable();
        return typeof selectable === 'boolean' ? this._fallbackModel : (selectable as T);
    });

    readonly isSelected = computed(
        () => !!this.currentSelectable() && this._selection.isItemSelected(this.selectableModel()),
    );

    readonly selectionMode = this._selection.currentSelectionMode;

    readonly effectiveNonFocusable = computed(() => this.nonFocusable() ?? this._defaultNonFocusable());

    readonly effectiveTabIndex = computed(() => {
        const custom = this.tabindex();
        if (custom !== undefined && custom !== null && String(custom) !== '0') {
            return custom;
        }
        return !this.currentSelectable() || this.effectiveNonFocusable() ? null : '0';
    });

    constructor() {
        let initialized = false;
        let previous = false;
        effect(() => {
            const current = this.isSelected();
            if (!initialized) {
                initialized = true;
                previous = current;
                return;
            }
            if (current !== previous) {
                previous = current;
                untracked(() => this.isSelectedChange.emit(current));
            }
        });
    }

    /** @internal Used by table selection directives to control default focusability. */
    setDefaultNonFocusable(value: boolean) {
        this._defaultNonFocusable.set(value);
    }

    /** Returns the model associated with this selectable element. */
    getSelectableModel(): T {
        return this.selectableModel();
    }

    /** Returns the comparison key of this selectable element. */
    getComparisonKey(): unknown {
        return this._selection.getSelectionComparisonKey(this.getSelectableModel());
    }

    /** Toggles selection of this element. */
    toggle(select?: boolean) {
        this._selection.toggle(this.getSelectableModel(), select);
    }
}

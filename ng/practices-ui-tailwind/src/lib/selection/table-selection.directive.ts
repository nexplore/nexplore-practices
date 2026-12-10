import { ChangeDetectionStrategy, Component, computed, DestroyRef, Directive, effect, inject } from '@angular/core';
import { PuiTableDirective } from '../table/table.directive';
import { PuiSelectableDirective, PuiSelectionDirective } from './selection.directive';

/**
 * Composable selection checkbox for a `puiTable`:
 * - Inside `th[puiTableHead]`: toggles all selectable rows (supports indeterminate state).
 * - Inside `tr[puiTableRow][selectable]` / `td[puiTableCell]`: toggles that row.
 */
@Component({
    selector: 'pui-table-selection-checkbox',
    template: `<input
        type="checkbox"
        [checked]="checked()"
        [indeterminate]="indeterminate()"
        (change)="onChange($event)"
    />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'inline-flex items-center px-3',
    },
})
export class PuiTableSelectionCheckboxComponent {
    private readonly _selectableRow = inject(PuiSelectableDirective, { optional: true });
    private readonly _selection = inject(PuiSelectionDirective);

    readonly isSelectAll = !this._selectableRow;

    readonly checked = computed(() =>
        this._selectableRow ? this._selectableRow.isSelected() : this._selection.allSelected(),
    );

    readonly indeterminate = computed(() => (this._selectableRow ? false : this._selection.someSelected()));

    onChange(event: Event) {
        const checked = (event.target as HTMLInputElement).checked;
        if (this._selectableRow) {
            this._selectableRow.toggle(checked);
        } else {
            this._selection.toggleAll(checked);
        }
    }
}

/**
 * Bridges `puiSelection` to a composable `table[puiTable]`, updating `role` (`grid`) and `aria-multiselectable`.
 */
@Directive({
    selector:
        'table[puiTable][puiSelection], table[puiTable][selectionMode], table[puiTable][selectedItem], table[puiTable][selectedItems]',
    host: {
        '[attr.aria-multiselectable]': "isMulti() ? 'true' : null",
    },
})
export class PuiTableSelectionDirective {
    private readonly _table = inject(PuiTableDirective);
    private readonly _selection = inject(PuiSelectionDirective);
    private readonly _destroyRef = inject(DestroyRef);

    readonly isMulti = computed(() => this._selection.currentSelectionMode() === 'multi');

    constructor() {
        effect(() => {
            const mode = this._selection.currentSelectionMode();
            this._table.setRoleOverride(mode === 'disabled' ? 'table' : 'grid');
        });

        this._destroyRef.onDestroy(() => this._table.setRoleOverride(null));
    }
}

/**
 * Selects the row on click in single selection mode and highlights the selected row.
 */
@Directive({
    selector: 'tr[puiTableRow][puiSelectable], tr[puiTableRow][selectable]',
    host: {
        '[class]': 'hostClasses()',
        '[attr.data-state]': "isSelected() ? 'selected' : null",
        '(click)': 'onClick($event)',
    },
})
export class PuiTableSelectableDirective {
    private readonly _selectable = inject(PuiSelectableDirective);

    readonly isSelected = this._selectable.isSelected;

    private readonly _isSingleSelectable = computed(
        () => !!this._selectable.currentSelectable() && this._selectable.selectionMode() === 'single',
    );

    protected readonly hostClasses = computed(() => {
        const singleSelectable = this._isSingleSelectable();
        const isSelected = this._selectable.isSelected();
        return {
            'transition-all': singleSelectable,
            'duration-200': singleSelectable,
            'cursor-pointer': singleSelectable,
            'active:scale-x-95': singleSelectable,
            'hover:bg-very-light-secondary': singleSelectable && !isSelected,
            'hover:bg-surface-hover': singleSelectable && isSelected,
            'bg-dark-highlight': isSelected && this._selectable.selectionMode() === 'single',
        };
    });

    onClick(event: MouseEvent) {
        if ((event?.target as HTMLElement | null)?.closest?.('pui-table-selection-checkbox')) {
            return;
        }

        if (this._isSingleSelectable()) {
            this._selectable.toggle();
        }
    }
}

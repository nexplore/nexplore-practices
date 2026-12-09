import { ChangeDetectionStrategy, Component, computed, Directive, effect, inject, untracked } from '@angular/core';
import { PuiTableComponent } from '../table/table.component';
import { PuiSelectableDirective, PuiSelectionDirective } from './selection.directive';

/**
 * The checkbox rendered in the selection column of a table in multi selection mode.
 * In the header it selects or deselects all rows, in a row it selects or deselects the row.
 */
@Component({
    selector: 'pui-table-selection-checkbox',
    template: `<input type="checkbox" [checked]="checked()" (change)="onChange($event)" />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PuiTableSelectionCheckboxComponent {
    private readonly _selectableRow = inject(PuiSelectableDirective, { optional: true });
    private readonly _selection = inject(PuiSelectionDirective);

    readonly checked = computed(() =>
        this._selectableRow ? this._selectableRow.isSelected() : this._selection.allSelected(),
    );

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
 * Adds a checkbox column to the table in multi selection mode.
 */
@Directive({
    selector: 'pui-table[selectionMode]',
})
export class PuiTableSelectionDirective {
    constructor() {
        const table = inject(PuiTableComponent);
        const selection = inject(PuiSelectionDirective);

        effect(() => {
            const selectionMode = selection.currentSelectionMode();
            untracked(() =>
                table.setBeforeColumnTemplate(
                    selectionMode === 'multi' ? { componentType: PuiTableSelectionCheckboxComponent } : null,
                ),
            );
        });
    }
}

/**
 * Selects the row on click in single selection mode, and highlights the selected row.
 */
@Directive({
    selector: 'pui-table-row[puiSelectable], pui-table-row[selectable]',
    host: {
        '[class]': 'hostClasses()',
        '(click)': 'onClick()',
    },
})
export class PuiTableSelectableDirective {
    private readonly _selectable = inject(PuiSelectableDirective);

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

    onClick() {
        if (this._isSingleSelectable()) {
            this._selectable.toggle();
        }
    }
}

import {
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    contentChildren,
    DestroyRef,
    Directive,
    effect,
    ElementRef,
    forwardRef,
    inject,
    input,
    untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { merge } from 'rxjs';
import { PuiCheckboxComponent } from '../checkbox/checkbox.component';
import { PuiTableDirective } from '../table/table.directive';
import { PuiSelectableDirective, PuiSelectionDirective } from './selection.directive';

/**
 * Composable selection checkbox for a `puiTable`, rendered with `pui-checkbox`:
 * - Inside `th[puiTableHead]`: toggles all selectable rows (with indeterminate state and translated label).
 * - Inside `tr[puiTableRow][selectable]` / `td[puiTableCell]`: toggles that row.
 */
@Component({
    selector: 'pui-table-selection-checkbox',
    template: `<pui-checkbox
        [inline]="true"
        [checked]="checked()"
        (checkedChange)="onChange($event)"
        [indeterminate]="indeterminate()"
        [title]="selectLabelKey | translate"
        [tabIndex]="isRowCheckboxInClickableRow() ? -1 : null"
    />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiCheckboxComponent, TranslatePipe],
    host: {
        class: 'inline-flex items-center px-3',
    },
})
export class PuiTableSelectionCheckboxComponent {
    private readonly _selectableRow = inject(PuiSelectableDirective, { optional: true });
    private readonly _selection = inject(PuiSelectionDirective);
    private readonly _tableSelection = inject(
        forwardRef(() => PuiTableSelectionDirective),
        { optional: true },
    );

    readonly isSelectAll = !this._selectableRow;

    readonly selectLabelKey = this.isSelectAll
        ? 'Practices.Labels_Table_SelectAll'
        : 'Practices.Labels_Table_SelectRow';

    readonly checked = computed(() =>
        this._selectableRow ? this._selectableRow.isSelected() : this._selection.allSelected(),
    );

    readonly indeterminate = computed(() => (this._selectableRow ? false : this._selection.someSelected()));

    readonly isRowCheckboxInClickableRow = computed(
        () => !this.isSelectAll && !!this._tableSelection?.effectiveUseClickableRows(),
    );

    onChange(checked: boolean) {
        if (this._selectableRow) {
            this._selectableRow.toggle(checked);
        } else {
            this._selection.toggleAll(checked);
        }
    }
}

/**
 * Bridges `puiSelection` to a composable `table[puiTable]`:
 * - Switches table/cell ARIA roles to `grid` / `gridcell` while selection is active.
 * - Sets `aria-multiselectable="true"` in multi selection mode.
 * - Controls `useClickableRows` (defaults to `true` when no `pui-table-selection-checkbox` is present,
 *   `false` when checkboxes are rendered, unless explicitly overridden).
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

    /**
     * If `true`, table rows are focusable and can be toggled by clicking or pressing Enter / Space.
     * Defaults to `true` when no `pui-table-selection-checkbox` is projected, and `false` otherwise.
     */
    readonly useClickableRows = input<boolean | undefined, unknown>(undefined, {
        transform: (value: unknown) => (value === undefined ? undefined : booleanAttribute(value)),
    });

    private readonly _checkboxes = contentChildren(PuiTableSelectionCheckboxComponent, { descendants: true });

    readonly isMulti = computed(() => this._selection.currentSelectionMode() === 'multi');

    readonly hasCheckboxes = computed(() => this._checkboxes().length > 0);

    readonly effectiveUseClickableRows = computed(() => {
        if (this._selection.currentSelectionMode() === 'disabled') {
            return false;
        }
        return this.useClickableRows() ?? !this.hasCheckboxes();
    });

    constructor() {
        effect(() => {
            const mode = this._selection.currentSelectionMode();
            this._table.setRoleOverride(mode === 'disabled' ? 'table' : 'grid');
        });

        this._destroyRef.onDestroy(() => this._table.setRoleOverride(null));
    }
}

/**
 * Makes a selectable table row clickable and keyboard-accessible (Enter / Space) when
 * `useClickableRows` is active, and applies selection highlight + ARIA attributes.
 */
@Directive({
    selector: 'tr[puiTableRow][puiSelectable], tr[puiTableRow][selectable]',
    host: {
        '[class]': 'hostClasses()',
        '[attr.data-state]': "isSelected() ? 'selected' : null",
        '[attr.aria-keyshortcuts]': "isRowClickable() ? 'Enter Space' : null",
        '[attr.title]': 'rowTitle()',
        '(click)': 'onClick($event)',
        '(keydown.enter)': 'onKeydown($event)',
        '(keydown.space)': 'onKeydown($event)',
    },
})
export class PuiTableSelectableDirective {
    private readonly _selectable = inject(PuiSelectableDirective);
    private readonly _tableSelection = inject(PuiTableSelectionDirective);
    private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly _translate = inject(TranslateService);

    private readonly _translationsChange = toSignal(
        merge(this._translate.onLangChange, this._translate.onTranslationChange, this._translate.onDefaultLangChange),
    );

    readonly isSelected = this._selectable.isSelected;

    readonly isRowClickable = computed(
        () => !!this._selectable.currentSelectable() && this._tableSelection.effectiveUseClickableRows(),
    );

    readonly rowTitle = computed(() => {
        this._translationsChange();
        return this.isRowClickable() ? this._translate.instant('Practices.Labels_Table_SelectRow') : null;
    });

    protected readonly hostClasses = computed(() => {
        const clickable = this.isRowClickable();
        const isSelected = this._selectable.isSelected();
        return {
            'transition-all': clickable,
            'duration-200': clickable,
            'cursor-pointer': clickable,
            'active:scale-x-95': clickable,
            'hover:bg-very-light-secondary': clickable && !isSelected,
            'hover:bg-surface-hover': clickable && isSelected,
            'bg-dark-highlight': isSelected && clickable,
        };
    });

    constructor() {
        effect(() => {
            const clickable = this._tableSelection.effectiveUseClickableRows();
            untracked(() => this._selectable.setDefaultNonFocusable(!clickable));
        });
    }

    onClick(event: MouseEvent) {
        if ((event?.target as HTMLElement | null)?.closest?.('pui-table-selection-checkbox')) {
            return;
        }

        this._toggleIfClickable();
    }

    onKeydown(event: Event) {
        if (event.target !== this._elementRef.nativeElement) {
            return;
        }

        if (this._toggleIfClickable()) {
            event.preventDefault();
        }
    }

    private _toggleIfClickable(): boolean {
        if (this.isRowClickable()) {
            this._selectable.toggle();
            return true;
        }

        return false;
    }
}

import { computed, Directive, ElementRef, inject, input } from '@angular/core';
import { SELECTION } from '../core/features/selection.feature';
import { TableRow } from '../core/table-feature';
import { isFromInteractiveElement, PuiTableHost } from '../table-host';
import { PuiRowClickDirective } from './row-click.directive';

/**
 * Makes a row selectable (`SELECTION`): it sets `aria-selected`, toggles on click (unless the table has
 * `(puiRowClick)`) and on Space (and Enter without row click). The layouts put it on every row once the table uses
 * selection (`puiSelection` or a `pui-selection-column`).
 */
@Directive({
    selector: '[puiSelectableRow]',
    host: {
        '[attr.aria-selected]': 'active() ? selected() : null',
        '[attr.data-state]': 'selected() ? "selected" : null',
        '[attr.data-selectable]': 'active() || null',
        '(click)': 'onClick($event)',
        '(keydown)': 'onKeydown($event)',
    },
})
export class PuiSelectableRowDirective {
    private readonly _host = inject(PuiTableHost);
    private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    private readonly _rowClick = inject(PuiRowClickDirective, { optional: true });

    /** The row, `null` disables selection on this row */
    readonly puiSelectableRow = input<TableRow<unknown> | null | undefined>(undefined);

    private readonly _selection = computed(() =>
        this._host.core.has(SELECTION) ? this._host.core.use(SELECTION) : null,
    );
    readonly active = computed(() => !!this.puiSelectableRow() && !!this._selection());
    readonly selected = computed(() => {
        const row = this.puiSelectableRow();
        const selection = this._selection();
        return !!row && !!selection && selection.isSelected(row.item);
    });

    onClick(event: MouseEvent) {
        if (this._rowClick || isFromInteractiveElement(event, this._element)) return;
        this._toggle();
    }

    onKeydown(event: KeyboardEvent) {
        if (event.target !== this._element) return;
        if (event.key === ' ' || (event.key === 'Enter' && !this._rowClick)) {
            event.preventDefault();
            this._toggle();
        }
    }

    private _toggle() {
        const row = this.puiSelectableRow();
        if (row && this.active()) this._selection()?.toggle(row.item);
    }
}

import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, input } from '@angular/core';
import { PuiRowClickDirective } from '../behaviors/row-click.directive';
import { SELECTION } from '../core/features/selection.feature';
import { TableRow } from '../core/table-feature';
import { isFromInteractiveElement, PuiTableHost } from '../table-host';

/**
 * A data row (`<tr pui-row>` / `<div pui-row>`). Focusable when rows are interactive (selection, row click), with
 * ArrowUp/ArrowDown/Home/End moving between rows and Enter emitting `(puiRowClick)`.
 */
@Component({
    selector: '[pui-row]',
    template: '<ng-content />',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'pui-row',
        '[attr.role]': 'host.layout === "grid" ? "row" : null',
        '[attr.tabindex]': 'focusable() ? 0 : null',
        '[attr.data-clickable]': 'clickable() || null',
        '(click)': 'onClick($event)',
        '(keydown)': 'onKeydown($event)',
    },
})
export class PuiRowComponent<TData = any> {
    protected readonly host = inject<PuiTableHost<TData>>(PuiTableHost);
    private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    private readonly _rowClick = inject<PuiRowClickDirective<TData>>(PuiRowClickDirective, { optional: true });

    readonly row = input.required<TableRow<TData>>();

    readonly clickable = computed(() => !!this._rowClick);
    readonly focusable = computed(() => this.clickable() || this.host.core.has(SELECTION));

    onClick(event: MouseEvent) {
        if (this._rowClick && !isFromInteractiveElement(event, this._element)) {
            this._rowClick.puiRowClick.emit(this.row().item);
        }
    }

    onKeydown(event: KeyboardEvent) {
        if (event.target !== this._element) return;
        if (event.key === 'Enter' && this._rowClick) {
            event.preventDefault();
            this._rowClick.puiRowClick.emit(this.row().item);
            return;
        }
        const rows = Array.from(this.host.element.querySelectorAll<HTMLElement>('.pui-row[tabindex="0"]'));
        const index = rows.indexOf(this._element);
        const target =
            event.key === 'ArrowDown'
                ? rows[index + 1]
                : event.key === 'ArrowUp'
                  ? rows[index - 1]
                  : event.key === 'Home'
                    ? rows[0]
                    : event.key === 'End'
                      ? rows[rows.length - 1]
                      : undefined;
        if (target) {
            event.preventDefault();
            target.focus();
        }
    }
}

/** A header row (`<tr pui-header-row>` / `<div pui-header-row>`). */
@Component({
    selector: '[pui-header-row]',
    template: '<ng-content />',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'pui-header-row',
        '[attr.role]': 'host.layout === "grid" ? "row" : null',
    },
})
export class PuiHeaderRowComponent {
    protected readonly host = inject(PuiTableHost);
}

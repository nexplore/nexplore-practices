import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { defaultColumnValue, TableColumnModel, TableRow } from '../core/table-feature';
import { PuiCellContext, PuiFooterContext, PuiTableHost } from '../table-host';

/**
 * Data cell (`<td pui-cell>` in `pui-table`, `<div pui-cell>` in `pui-grid-table`). Renders the column's `*puiCell`
 * template with the row item, or `item[column]`.
 */
@Component({
    selector: '[pui-cell]',
    template: `
        @if (showLabel() && !hideLabel()) {
            <span class="pui-cell__label" aria-hidden="true">{{ label() }}</span>
        }
        @if (template(); as template) {
            <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletContext]="context()" />
        } @else {
            {{ value() }}
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgTemplateOutlet],
    host: {
        class: 'pui-cell',
        '[attr.role]': 'role()',
        '[attr.data-column-id]': 'column().id',
        '[attr.data-align]': 'align()',
    },
})
export class PuiCellComponent<TData = any> {
    private readonly _host = inject<PuiTableHost<TData>>(PuiTableHost);

    readonly column = input.required<TableColumnModel<TData>>();
    readonly row = input.required<TableRow<TData>>();
    /** Shows the column label inside the cell (stacked card layouts of `pui-grid-table`) */
    readonly showLabel = input(false);

    private readonly _definition = computed(() => this._host.columnDefinition(this.column().id));
    protected readonly template = computed(() => this._definition()?.cellTemplate());
    protected readonly context = computed<PuiCellContext<TData>>(() => ({
        $implicit: this.row().item,
        row: this.row(),
        column: this.column(),
    }));
    protected readonly value = computed(() => defaultColumnValue(this.row().item, this.column().id) ?? '');
    protected readonly label = computed(() => this.column().def.label ?? this.column().id);
    protected readonly hideLabel = computed(() => this._definition()?.hideHeaderLabel());
    protected readonly align = computed(() => this._definition()?.align() ?? 'start');
    protected readonly role = computed(() =>
        this._host.interactive() ? 'gridcell' : this._host.layout === 'grid' ? 'cell' : null,
    );
}

/** Footer cell of a column: renders its `*puiFooter` template with the displayed rows. */
@Component({
    selector: '[pui-footer-cell]',
    template: `
        @if (template(); as template) {
            <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletContext]="context()" />
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgTemplateOutlet],
    host: {
        class: 'pui-footer-cell',
        '[attr.role]': 'role()',
        '[attr.data-column-id]': 'column().id',
        '[attr.data-align]': 'align()',
    },
})
export class PuiFooterCellComponent<TData = any> {
    private readonly _host = inject<PuiTableHost<TData>>(PuiTableHost);

    readonly column = input.required<TableColumnModel<TData>>();

    private readonly _definition = computed(() => this._host.columnDefinition(this.column().id));
    protected readonly template = computed(() => this._definition()?.footerTemplate());
    protected readonly context = computed<PuiFooterContext<TData>>(() => ({
        $implicit: this._host.core.rows(),
        column: this.column(),
    }));
    protected readonly align = computed(() => this._definition()?.align() ?? 'start');
    protected readonly role = computed(() =>
        this._host.interactive() ? 'gridcell' : this._host.layout === 'grid' ? 'cell' : null,
    );
}

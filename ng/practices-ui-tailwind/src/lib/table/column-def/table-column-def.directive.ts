import { booleanAttribute, contentChild, Directive, inject, input, TemplateRef } from '@angular/core';
import { TableColumnItem } from '../table-view-source';
import { CssGridSize } from '../table.types';

export interface PuiTableHeaderCellContext {
    $implicit: PuiTableColumnDefDirective;
}

export interface PuiTableCellContext<T = any> {
    $implicit: T;
    index: number;
    column: PuiTableColumnDefDirective;
}

export interface PuiTableFooterCellContext {
    $implicit: PuiTableColumnDefDirective;
}

/**
 * Defines the header template for a `puiTableColumnDef`.
 */
@Directive({
    selector: '[puiTableHeaderCellDef]',
})
export class PuiTableHeaderCellDefDirective {
    readonly template = inject(TemplateRef<PuiTableHeaderCellContext>);
}

/**
 * Defines the body cell template for a `puiTableColumnDef`.
 */
@Directive({
    selector: '[puiTableCellDef]',
})
export class PuiTableCellDefDirective<T = any> {
    readonly template = inject(TemplateRef<PuiTableCellContext<T>>);
}

/**
 * Defines the footer cell template for a `puiTableColumnDef`.
 */
@Directive({
    selector: '[puiTableFooterCellDef]',
})
export class PuiTableFooterCellDefDirective {
    readonly template = inject(TemplateRef<PuiTableFooterCellContext>);
}

/**
 * Declarative column definition block for dynamic or reusable table layouts.
 *
 * Pair with `puiTableHeaderCellDef`, `puiTableCellDef`, and optional `puiTableFooterCellDef` templates,
 * then render via `pui-data-table` or manually with `table.resolveColumns(displayedColumns())`.
 */
@Directive({
    selector: '[puiTableColumnDef]',
})
export class PuiTableColumnDefDirective {
    readonly name = input.required<string>({ alias: 'puiTableColumnDef' });

    /** Optional static header label used when no `puiTableHeaderCellDef` template is provided. */
    readonly label = input<string | undefined>(undefined);

    readonly field = input<TableColumnItem<any> | undefined>(undefined);

    readonly sortable = input<boolean | undefined, unknown>(undefined, {
        transform: (value: unknown) => (value === undefined ? undefined : booleanAttribute(value)),
    });

    readonly align = input<'left' | 'center' | 'right'>('left');

    readonly noPadding = input(false, { transform: booleanAttribute });

    readonly size = input<CssGridSize | undefined>(undefined);

    /** Optional column span applied to body cells for this column (e.g. `2` or `'full'`). */
    readonly colspan = input<number | string | undefined>(undefined);

    readonly headerClass = input('');

    readonly cellClass = input('');

    readonly headerCellDef = contentChild(PuiTableHeaderCellDefDirective);
    readonly cellDef = contentChild(PuiTableCellDefDirective);
    readonly footerCellDef = contentChild(PuiTableFooterCellDefDirective);
}

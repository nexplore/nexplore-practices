import { Directive, inject, TemplateRef } from '@angular/core';
import { PuiSelectionDirective } from '../../selection/selection.directive';
import { PuiTableViewSourceDirective } from '../data-source/table-view-source.directive';

export interface PuiDataTableRowContext<T = unknown> {
    $implicit: T;
    index: number;
}

export interface PuiDataTableSelectionHeaderContext<T = unknown> {
    $implicit: PuiSelectionDirective<T> | null;
}

export interface PuiDataTableStatusContext<T = unknown> {
    $implicit: PuiTableViewSourceDirective<T>;
}

/** Projects a toolbar above the table in `pui-data-table`. */
@Directive({
    selector: '[puiDataTableToolbar]',
})
export class PuiDataTableToolbarDirective {}

/** Projects custom pagination into the footer of `pui-data-table`, replacing default pagination. */
@Directive({
    selector: '[puiDataTablePagination]',
})
export class PuiDataTablePaginationDirective {}

/** Projects extra footer content into `pui-data-table` (e.g. selection summary). */
@Directive({
    selector: '[puiDataTableFooter]',
})
export class PuiDataTableFooterDirective {}

/** Custom caption template for `pui-data-table`, replacing the `[caption]` input. */
@Directive({
    selector: '[puiDataTableCaption]',
})
export class PuiDataTableCaptionDefDirective {
    readonly template = inject(TemplateRef<void>);
}

/** Custom empty-state template for `pui-data-table`, replacing the default `pui-table-empty`. */
@Directive({
    selector: '[puiDataTableEmpty]',
})
export class PuiDataTableEmptyDefDirective {
    readonly template = inject(TemplateRef<void>);
}

/** Custom loading-state template for `pui-data-table`, replacing the default `pui-table-loading`. */
@Directive({
    selector: '[puiDataTableLoading]',
})
export class PuiDataTableLoadingDefDirective {
    readonly template = inject(TemplateRef<void>);
}

/** Custom live-region status template for `pui-data-table`, replacing the default `pui-table-status`. */
@Directive({
    selector: '[puiDataTableStatus]',
})
export class PuiDataTableStatusDefDirective<T = unknown> {
    readonly template = inject(TemplateRef<PuiDataTableStatusContext<T>>);
}

/** Row actions cell template for `pui-data-table`, adding a trailing actions column. */
@Directive({
    selector: '[puiDataTableRowActions]',
})
export class PuiDataTableRowActionsDefDirective<T = unknown> {
    readonly template = inject(TemplateRef<PuiDataTableRowContext<T>>);
}

/** Custom header selection checkbox template for `pui-data-table`, replacing the default select-all checkbox. */
@Directive({
    selector: '[puiDataTableSelectionHeader]',
})
export class PuiDataTableSelectionHeaderDefDirective<T = unknown> {
    readonly template = inject(TemplateRef<PuiDataTableSelectionHeaderContext<T>>);
}

/** Custom row selection checkbox template for `pui-data-table`, replacing the default row checkbox. */
@Directive({
    selector: '[puiDataTableSelectionCell]',
})
export class PuiDataTableSelectionCellDefDirective<T = unknown> {
    readonly template = inject(TemplateRef<PuiDataTableRowContext<T>>);
}

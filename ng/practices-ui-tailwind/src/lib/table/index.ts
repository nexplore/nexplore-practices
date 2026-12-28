import { PuiColumnResizeDirective, PuiColumnResizeHandleComponent } from './behaviors/column-resize.directive';
import { PuiInfiniteScrollDirective } from './behaviors/infinite-scroll.directive';
import { PuiRowClickDirective } from './behaviors/row-click.directive';
import { PuiRowHoverDirective } from './behaviors/row-hover.directive';
import { PuiSelectableRowDirective } from './behaviors/selectable-row.directive';
import { PuiSortHeaderDirective } from './behaviors/sort-header.directive';
import { PuiStickyColumnDirective } from './behaviors/sticky-column.directive';
import { PuiCellDefDirective, PuiFooterDefDirective, PuiHeaderDefDirective } from './column/cell-templates.directive';
import { PuiColumnGroupComponent } from './column/column-group.component';
import { PuiColumnComponent } from './column/column.component';
import { PuiRowActionsDirective, PuiRowDetailDirective } from './column/row-templates.directive';
import { PuiSelectionColumnComponent } from './column/selection-column.component';
import { PuiTableViewSourceDirective } from './data-source/table-view-source.directive';
import { PuiGridTableComponent } from './layout/grid-table.component';
import { PuiRowLayoutComponent } from './layout/row-layout.component';
import { PuiTableComponent } from './layout/table.component';
import { PuiTablePageSizeComponent } from './pagination/table-page-size.component';
import { PuiTablePaginationComponent } from './pagination/table-pagination.component';
import { PUI_TABLE_STATE } from './state/table-state.directives';
import { PuiTableEmptyComponent } from './status/table-empty.component';
import { PuiTableLoadingComponent } from './status/table-loading.component';
import { PuiColumnVisibilityMenuComponent } from './toolbar/column-visibility-menu.component';
import { PuiColumnFilterDirective, PuiTableFilterDirective } from './toolbar/table-filter.directive';
import { PuiTableToolbarComponent } from './toolbar/table-toolbar.component';

export * from './behaviors/column-resize.directive';
export * from './behaviors/infinite-scroll.directive';
export * from './behaviors/row-click.directive';
export * from './behaviors/row-hover.directive';
export * from './behaviors/selectable-row.directive';
export * from './behaviors/sort-header.directive';
export * from './behaviors/sticky-column.directive';
export * from './column/cell-templates.directive';
export * from './column/column-group.component';
export * from './column/column.component';
export * from './column/row-templates.directive';
export * from './column/selection-column.component';
export * from './core';
export * from './data-source/table-view-source.directive';
export * from './layout/grid-table.component';
export * from './layout/row-layout.component';
export * from './layout/table-layout-base';
export * from './layout/table.component';
export * from './pagination/config';
export * from './pagination/table-page-size.component';
export * from './pagination/table-pagination.component';
export * from './parts/cell.component';
export * from './parts/header-cell.component';
export * from './parts/row.component';
export * from './state/table-state.directives';
export * from './status/table-empty.component';
export * from './status/table-loading.component';
export * from './status/table-status.component';
export * from './table-host';
export * from './table-view-source';
export type { CssGridSize, CssSizeUnit } from './table.types';
export * from './toolbar/column-visibility-menu.component';
export * from './toolbar/table-filter.directive';
export * from './toolbar/table-toolbar.component';

/** Everything a template needs for `pui-table` and `pui-grid-table`: `imports: [PUI_TABLE]` */
export const PUI_TABLE = [
    PuiTableComponent,
    PuiGridTableComponent,
    PuiRowLayoutComponent,
    PuiColumnComponent,
    PuiColumnGroupComponent,
    PuiSelectionColumnComponent,
    PuiCellDefDirective,
    PuiHeaderDefDirective,
    PuiFooterDefDirective,
    PuiRowActionsDirective,
    PuiRowDetailDirective,
    PuiSortHeaderDirective,
    PuiColumnResizeDirective,
    PuiColumnResizeHandleComponent,
    PuiSelectableRowDirective,
    PuiStickyColumnDirective,
    PuiRowClickDirective,
    PuiRowHoverDirective,
    PuiInfiniteScrollDirective,
    ...PUI_TABLE_STATE,
    PuiTableViewSourceDirective,
    PuiTableToolbarComponent,
    PuiTableFilterDirective,
    PuiColumnFilterDirective,
    PuiColumnVisibilityMenuComponent,
    PuiTablePaginationComponent,
    PuiTablePageSizeComponent,
    PuiTableEmptyComponent,
    PuiTableLoadingComponent,
] as const;

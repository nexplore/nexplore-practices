# Table Architecture

The table in `@nexplore/practices-ui-tailwind` is built from small, standalone, OnPush, signal-based building blocks layered over native HTML table elements (`<table>`, `<thead>`, `<tbody>`, `<tfoot>`, `<caption>`, `<tr>`, `<th>`, `<td>`), with an optional composable `<pui-data-table>` shell on top for concise common-case syntax.

## Layers

1. **Structural primitives** (zero data-source or RxJS dependency)
    - `table[puiTable]` (`PuiTableDirective`): root styling, ARIA role coordination (`table` / `grid`), busy pulse, and column-def registry.
    - `thead[puiTableHeader]` (`PuiTableHeaderDirective`), `tbody[puiTableBody]` (`PuiTableBodyDirective`), `tfoot[puiTableFooter]` / `[puiTableFooter]` (`PuiTableFooterDirective`), `caption[puiTableCaption]` (`PuiTableCaptionDirective`).
    - `tr[puiTableRow]` (`PuiTableRowDirective`): row border state (`borderBottom`, `borderTop`).
    - `th[puiTableHead]` (`PuiTableHeadDirective`): alignment, padding, and automatic `aria-sort` sync from a nested sort trigger.
    - `td[puiTableCell]` (`PuiTableCellDirective`): alignment, padding, row borders, footer emphasis, ellipsis title (`PuiAddTitleIfEllipsisDirective`), and `cell` / `gridcell` role.
    - `[puiTableCell][hoverEmphasis]` (`PuiTableHoverEmphasisDirective`): hover underline emphasis.

2. **Data-source bridge (opt-in)**
    - `[puiTableViewSource]` (`PuiTableViewSourceDirective`): attaches a `TableViewSource<T>` to a `<table>` or an enclosing wrapper element, registers it with `StatusService`, and exposes signal projections (`items`, `itemsCount`, `busy`, `noItems`, `busyAndNoItems`, `columns`, `interactionNotification`).

3. **Declarative column definitions (opt-in)**
    - `[puiTableColumnDef]` (`PuiTableColumnDefDirective`) with `[puiTableHeaderCellDef]`, `[puiTableCellDef]`, and optional `[puiTableFooterCellDef]`.
    - `table.resolveColumns(names)` resolves an ordered column list so consumers can show, hide, or reorder columns dynamically with `@for` and `ngTemplateOutlet`.

4. **Sorting (opt-in, standalone or `TableViewSource`-connected)**
    - `pui-table-sort` (`PuiTableSortButtonComponent`): works standalone with `[(sortDirection)]` or connected to a `TableViewSource` column (`[column]="source.columns.name"`). Registers its `ariaSort` signal on the enclosing `th[puiTableHead]`.
    - `pui-table-column-label` (`PuiTableColumnLabelComponent`): reactive translated header label for non-sortable `TableViewSource` columns.

5. **Selection (opt-in, in `src/lib/selection`)**
    - `[puiSelection]` (`PuiSelectionDirective`) + `[puiSelectable]` (`PuiSelectableDirective`): headless single/multi selection state usable on tables or any list, with `selectionComparisonKey` (global default via `providePracticesTailwind({ selection: { defaultSelectionComparisonKey } })`), `selectAll` / `selectAllChange` / `selectAllIndeterminate`, `aria-selected`, and `tabindex`.
    - `table[puiTable][selectionMode]` (`PuiTableSelectionDirective`) + `tr[puiTableRow][selectable]` (`PuiTableSelectableDirective`): switches table/cell roles to `grid` / `gridcell`, sets `aria-multiselectable`, toggles rows with click or Enter/Space (`useClickableRows` defaults to `true` when no checkboxes are rendered, `false` otherwise), and exposes `aria-keyshortcuts` and a localized row title.
    - `pui-table-selection-checkbox` (`PuiTableSelectionCheckboxComponent`): explicit composable header (select-all with indeterminate) and row `pui-checkbox` placed directly in `<th>` / `<td>`—no hidden column injection.

6. **Row actions, states & pagination (opt-in)**
    - `tr[puiTableRow][puiTableRowActionTrigger]` + `[puiTableRowAction]` + `pui-table-col-actions` (uses `@angular/cdk/menu`).
    - `pui-table-loading`, `pui-table-empty`, and `pui-table-status` (`aria-live="polite"`).
    - `pui-table-pagination` + `pui-table-page-size` (works connected to `[puiTableViewSource]`, via explicit `[tableViewSource]`, or standalone with `[totalItems]`).
    - `pui-table-pagination-infinite-scroll`.

7. **CSS Grid layout & sticky header/footer (opt-in)**
    - Set `[useGridLayout]="true"` on `table[puiTable]` (or `layout="grid"` on `<pui-data-table>`) to switch the table to CSS grid with subgrid rows (driven by `--pui-table-cols-template` from `th[puiTableHead]`'s `[size]` input or Tailwind width classes, overridable via `grid-cols-*`).
    - `[useStickyHeader]` / `[useStickyFooter]` on `table[puiTable]` (or `[stickyHeader]` / `[stickyFooter]` on `<pui-data-table>`, or per-element `[sticky]` on `thead[puiTableHeader]` / `tfoot[puiTableFooter]`) keep headers and footers pinned inside scroll containers such as a scrollable `pui-modal` (`[enableContentScroll]="true"`).
    - `td[puiTableCell][colspan]` mirrors native `colspan` and sets `--pui-colspan` (use `colspan="full"` or `>= 100` for full-width rows in grid layout).

8. **Composable high-level shell (`pui-data-table`)**
    - Built directly on top of the directives above, `puiTableColumnDef`, and `puiTableViewSource` (zero duplicated logic).
    - Flat signal inputs (`data` / `tableViewSource`, `columns`, `layout`, `stickyHeader`, `stickyFooter`, `sortable`, `selectable`, `paginate`, `rowActionTrigger`, etc.) replace repetitive boilerplate.
    - Every region stays overridable via content children or `ng-template` slots (`[puiDataTableToolbar]`, `[puiDataTableCaption]`, `[puiDataTableEmpty]`, `[puiDataTableLoading]`, `[puiDataTableStatus]`, `[puiDataTablePagination]` or `<pui-table-pagination>`, `[puiDataTableFooter]`, `[puiDataTableRowActions]`, `[puiDataTableSelectionHeader]`, `[puiDataTableSelectionCell]`).

## Directives vs `pui-data-table`

- **Use `pui-data-table`** for standard data tables (static array or `TableViewSource`, sorting, single/multi selection, pagination, row actions, sticky CSS grid layout). You get concise column declarations with sensible defaults and can override any slot without leaving the component.
- **Use raw `puiTable*` directives** when you need custom table structure that does not fit a uniform column list: multi-row or grouped headers, per-row `colspan` / `rowspan` variations, custom cell borders per row, expandable detail rows, or custom markup directly on `<tr>` / `<th>` / `<td>`.

```html
<!-- High-level pui-data-table -->
<pui-data-table [tableViewSource]="source" [trackBy]="trackById" selectable="multi" [paginate]="true">
    <ng-container puiTableColumnDef="name" />
    <ng-container puiTableColumnDef="created">
        <ng-template puiTableCellDef let-item>{{ item.created | date }}</ng-template>
    </ng-container>
</pui-data-table>
```

## Raw directives composition example

```html
<div [puiTableViewSource]="source" #vs="puiTableViewSource">
    <table puiTable class="w-full" selectionMode="multi" [(selectedItems)]="selected">
        <thead puiTableHeader>
            <tr puiTableRow>
                <th puiTableHead [noPadding]="true"><pui-table-selection-checkbox /></th>
                <th puiTableHead><pui-table-sort [column]="source.columns.name">Name</pui-table-sort></th>
            </tr>
        </thead>
        <tbody puiTableBody>
            @for (item of vs.items(); track item.id) {
            <tr puiTableRow [selectable]="item">
                <td puiTableCell [noPadding]="true"><pui-table-selection-checkbox /></td>
                <td puiTableCell>{{ item.name }}</td>
            </tr>
            } @if (vs.busyAndNoItems()) {
            <tr puiTableRow>
                <td puiTableCell [noPadding]="true" colspan="100"><pui-table-loading /></td>
            </tr>
            } @if (vs.busy() === false && vs.noItems() === true) {
            <tr puiTableRow>
                <td puiTableCell [noPadding]="true" colspan="100"><pui-table-empty /></td>
            </tr>
            }
        </tbody>
    </table>
    <div puiTableFooter>
        <pui-table-pagination>
            <pui-table-page-size>Items per page</pui-table-page-size>
        </pui-table-pagination>
    </div>
    <pui-table-status />
</div>
```

## Styles

The host and part styles of the table directives, `pui-data-table` and grid mode live in `table.css` next to this
file (`@layer components`); the clickable-row and selection-checkbox styles live in `../selection/selection.css`. Both
are imported by the library entry `src/tailwind.css` (or by the app's global stylesheet after `add-component`).
Consumer utilities on a host win over them, see [THEMING.md](../../../THEMING.md#overriding-styles).

# Table Architecture

The data tables of `@nexplore/practices-ui-tailwind` are built in three layers. Each layer works on its own: the core
without Angular templates or DOM, the behavior directives on any markup that provides a table host, the layouts on top
of both.

```
layouts      pui-table (native <table>)          pui-grid-table (CSS grid, row layouts)
               └── parts: [pui-header-row] [pui-header-cell] [pui-row] [pui-cell] [pui-footer-cell]
behaviors    puiSortHeader · puiColumnResize · puiSelectableRow · puiStickyColumn · (puiRowClick) · puiRowHover
             puiInfiniteScroll · state models on the table: [(puiSorting)] [(selected)] [(puiColumnSizing)] ...
core         TableCore: data, column defs, state slices, row pipeline, column pipeline
               └── features: SORTING · FILTERING · PAGINATION · SELECTION · COLUMN_SIZING · COLUMN_VISIBILITY · COLUMN_PINNING
```

## 1. Headless core (`core/`)

`TableCore` (`createTable()`) holds signals for the items (`data`), the column definitions (`columnDefs`), the loading
state (`busy`) and the row id (`rowId`). Everything else is a **state slice**: a writable signal per
`TableStateKey` (`SORTING_STATE`, `SELECTION_STATE`, `COLUMN_SIZING_STATE`, ...), created on first use.

Two pipelines turn the input into what is displayed:

- **Rows**: `coreRows` → row transforms by stage → `rows`. The built-in stages are `ROW_STAGE.filter` (100),
  `ROW_STAGE.sort` (200) and `ROW_STAGE.paginate` (300); `rowsBefore(stage)` reads the rows at any point (e.g. "select
  all" uses the rows before pagination).
- **Columns**: `orderedColumns` (definition order, `COLUMN_ORDER_STATE`, pinning) → column transforms by stage →
  `columns` (`COLUMN_STAGE.visibility`, `COLUMN_STAGE.pinning`).

A data source that sorts, filters or pages itself (a server) sets `MANUAL_STATE`; the features then keep their state but
leave the rows alone, and `ROW_COUNT_STATE` carries the total.

### Features

A feature is a self-contained unit: it creates its state slices, derived signals and commands, optionally adds row or
column transforms, and returns its API. Features never import each other; they meet in the state slices and pipelines.
All built-in features use the same public contract:

```ts
export interface TableFeature<TApi> {
    readonly name: string;
    setup<TData>(context: TableFeatureContext<TData>): TApi;
}

export interface TableFeatureContext<TData> {
    readonly table: TableCore<TData>;
    addRowTransform(stage: number, transform: (rows: readonly TableRow<TData>[]) => readonly TableRow<TData>[]): void;
    addColumnTransform(
        stage: number,
        transform: (columns: readonly TableColumnModel<TData>[]) => readonly TableColumnModel<TData>[],
    ): void;
}

export function defineTableFeature<TApi>(name: string, setup: <TData>(context: TableFeatureContext<TData>) => TApi);
```

`table.use(FEATURE)` registers a feature once per name and returns its API; `table.has(FEATURE)` tells (reactively)
whether it is registered. The specs in `core/table-core.spec.ts` test every feature against the core alone.

| Feature             | State slice(s)                        | API (excerpt)                                                      |
| ------------------- | ------------------------------------- | ------------------------------------------------------------------ |
| `SORTING`           | `SORTING_STATE`                       | `toggle(id, additive)`, `direction(id)`, `priority(id)`, `multi`   |
| `FILTERING`         | `FILTER_STATE`                        | `setGlobalFilter`, `setColumnFilter`, `globalFilterFn`, `filterFn` |
| `PAGINATION`        | `PAGINATION_STATE`, `ROW_COUNT_STATE` | `setPage`, `next`, `previous`, `setPageSize`, `pageCount`          |
| `SELECTION`         | `SELECTION_STATE`                     | `mode`, `comparisonKey`, `toggle`, `selectAll`, `someSelected`     |
| `COLUMN_SIZING`     | `COLUMN_SIZING_STATE`                 | `setSize` (clamped to `minSize`/`maxSize`), `cssSize`, `reset`     |
| `COLUMN_VISIBILITY` | `COLUMN_VISIBILITY_STATE`             | `toggle`, `setVisible`, `hideableColumns`, `showAll`               |
| `COLUMN_PINNING`    | `COLUMN_PINNING_STATE`                | `pin(id, 'start' \| 'end' \| null)`                                |

### Writing a custom feature

1. Define the state slices you need with `defineStateKey`.
2. Write the feature with `defineTableFeature`: read and write slices through `table.state(KEY)`, derive with
   `computed`, add transforms at a stage between the built-in ones if the feature changes rows or columns.
3. Register it with `table.use(FEATURE)`, usually from a small directive on the table (or from a column component).

Row expansion as an example (the "Custom feature" story uses exactly this):

```ts
const EXPANDED_STATE = defineStateKey<readonly unknown[]>('expanded', () => []);

export const EXPANSION = defineTableFeature('expansion', ({ table }) => {
    const expanded = table.state(EXPANDED_STATE);
    const isExpanded = (item: unknown) => expanded().includes(item);
    return {
        expanded: expanded.asReadonly(),
        isExpanded,
        toggle: (item: unknown) =>
            expanded.update((list) => (list.includes(item) ? list.filter((i) => i !== item) : [...list, item])),
        collapseAll: () => expanded.set([]),
    };
});

@Directive({ selector: '[appRowExpansion]', exportAs: 'rowExpansion' })
export class RowExpansionDirective {
    readonly api = inject(PuiTableHost).core.use(EXPANSION);
}
```

```html
<pui-table [data]="people" appRowExpansion #expansion="rowExpansion">
    <pui-column name="toggle" label="Details">
        <button *puiCell="let person" type="button" (click)="expansion.api.toggle(person)">…</button>
    </pui-column>
    <p *puiRowDetail="let person; when: expansion.api.isExpanded">{{ person.notes }}</p>
</pui-table>
```

Column reordering works the same way: a feature that writes `COLUMN_ORDER_STATE` (or adds a column transform), plus a
directive for drag and drop on the header cells. Neither needs a change in the core.

## 2. Behavior directives (`behaviors/`, `state/`)

Behaviors sit on the element they act on and reach the table through `PuiTableHost` (provided by the layouts):

| Directive              | On                 | Does                                                                                     |
| ---------------------- | ------------------ | ---------------------------------------------------------------------------------------- |
| `[puiSortHeader]`      | header cell        | Sorts on click / Enter / Space of its button, Shift adds a column, sets `aria-sort`      |
| `[puiColumnResize]`    | header cell        | Renders `pui-column-resize-handle`: pointer drag, arrow keys, Home/End, double-click fit |
| `[puiSelectableRow]`   | row                | `aria-selected`, toggles on click and Space                                              |
| `[puiStickyColumn]`    | header/cell/footer | `position: sticky` with the measured offset of the pinned columns before it              |
| `(puiRowClick)`        | table              | Emits the item of a clicked row (Enter on a focused row); ignores controls in the row    |
| `puiRowHover`          | table              | Emphasizes the row under the pointer                                                     |
| `puiInfiniteScroll`    | table              | Emits `loadMore` (or loads from the view source) when the end scrolls into view          |
| `[puiTableViewSource]` | table              | Feeds a `TableViewSource`: rows, busy, total; sorting and paging done by the source      |

Table-wide state is bound two-way in one place, the table element, and only when the consumer needs it:
`[(puiSorting)]` (+ `multiSort`), `puiSelection="single|multi"` with `[(selected)]` and `comparisonKey`,
`[(puiColumnSizing)]`, `[(puiPagination)]`, `[(puiColumnVisibility)]`, `[(puiColumnPinning)]`, `[(puiGlobalFilter)]`,
`[(puiColumnFilters)]`. A bound value replaces the slice, a user change updates the model.

## 3. Layouts (`layout/`, `parts/`, `column/`)

`pui-table` and `pui-grid-table` are different components, not a mode switch. Both register the `pui-column`
definitions with the core, render the same parts with the same behavior directives and project the same pieces:
`pui-table-toolbar` (above), `pui-table-pagination` (below), `pui-table-empty` / `pui-table-loading` (replacing the
defaults). Both render `pui-table-status` (`aria-live`).

- **`pui-table`**: a native `<table>` with `<caption>`, `<colgroup>` widths, `scope` on header cells and `colspan` header
  groups. Rows become `role="grid"` semantics only when they are interactive (selection, row click). Once a column is
  resized, the table switches to a fixed layout so widths apply exactly.
- **`pui-grid-table`**: a CSS grid (`role="table"`, or `grid` when interactive) whose tracks come from the column sizes;
  row groups and rows are subgrids. On top of the table layout it offers:
    - `pui-row-layout areas="'name age' 'notes notes'" columns="2fr 1fr"`: cells placed in named areas, rows over
      several lines, spans; the header follows the same template.
    - Several row layouts with `minWidth`: the layout follows the width of the table (table-like when wide, stacked
      cards with `labels` and `header="hidden"` when narrow) with the same column definitions.
    - Cell placement without a row layout: `colStart`, `colSpan`, `rowStart`, `rowSpan` on the column.
    - `pui-column-group` header groups spanning the tracks of their columns; `*puiRowDetail` rows spanning all tracks.
    - Resizing maps to grid tracks (a column that owns one track resizes it); pinning works with the template.
    - `aria-colindex` on every cell (reading order is the column order, wherever the cell is placed), `aria-colcount`,
      `aria-rowcount` / `aria-rowindex` when only a page of the rows is rendered.

Columns and row-context templates:

- `pui-column` defines a column (name, label, size, min/max size, sortable, resizable, hideable, pinned, align, filter
  hooks, placement). `pui-selection-column` adds checkboxes with "select all"; `pui-column-group` groups columns.
- Templates use microsyntax on the element itself: `*puiCell="let item"`, `*puiHeader`, `*puiFooter="let rows"`,
  `*puiRowActions="let item"` (a trailing actions column, pinned to the end) and `*puiRowDetail="let item; when: fn"`.
  The `pui/table-templates-microsyntax` lint rule reports `<ng-template>` / `<ng-container>` inside a table.

```html
<pui-grid-table [data]="people" label="People" puiSelection [(selected)]="selected" [(puiColumnSizing)]="widths">
    <pui-row-layout minWidth="640" areas="'selection name city actions'" columns="auto 2fr 1fr auto" />
    <pui-row-layout areas="'selection name actions' 'selection city actions'" columns="auto 1fr auto" labels />
    <pui-selection-column />
    <pui-column name="name" label="Name" sortable resizable />
    <pui-column name="city" label="City" sortable resizable />
    <button *puiRowActions="let person" type="button" puiButton size="small">Edit</button>
    <pui-table-pagination pageSize="20" />
</pui-grid-table>
```

## Styles

The styles of the layouts, parts, toolbar and pagination live in `table.css` next to this file (`@layer components`,
semantic tokens only), imported by the library entry `src/tailwind.css` (or by the app's global stylesheet after
`add-component`). Hosts carry a single `pui-*` class and expose state through `data-*` attributes (`data-pinned`,
`data-state="selected"`, `data-clickable`, `data-row-lines`, ...). Consumer utilities on a host win over these styles,
see [THEMING.md](../../../THEMING.md#overriding-styles).

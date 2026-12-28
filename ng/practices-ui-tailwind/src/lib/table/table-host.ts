import { Signal, TemplateRef } from '@angular/core';
import { TableCore } from './core/table-core';
import { TableColumnDef, TableColumnModel, TableRow } from './core/table-feature';

/** Context of a `*puiCell` template: `let item` is the row item. */
export interface PuiCellContext<TData = unknown> {
    $implicit: TData;
    row: TableRow<TData>;
    column: TableColumnModel<TData>;
}

/** Context of a `*puiFooter` template: `let rows` are the displayed rows. */
export interface PuiFooterContext<TData = unknown> {
    $implicit: readonly TableRow<TData>[];
    column: TableColumnModel<TData>;
}

/** Where a cell sits in a `pui-grid-table` row: a named area or grid lines. */
export interface PuiCellPlacement {
    readonly area?: string;
    readonly colStart?: number;
    readonly colSpan?: number;
    readonly rowStart?: number;
    readonly rowSpan?: number;
}

export type PuiCellAlign = 'start' | 'center' | 'end';

/**
 * Something that defines a column inside a layout: `pui-column`, `pui-selection-column` or the actions column of
 * `*puiRowActions`. The layout collects them in content order and registers their definitions with the core.
 */
export abstract class PuiColumnDefinition<TData = unknown> {
    abstract readonly def: Signal<TableColumnDef<TData>>;
    abstract readonly cellTemplate: Signal<TemplateRef<PuiCellContext<TData>> | undefined>;
    abstract readonly headerTemplate: Signal<TemplateRef<unknown> | undefined>;
    abstract readonly footerTemplate: Signal<TemplateRef<PuiFooterContext<TData>> | undefined>;
    abstract readonly placement: Signal<PuiCellPlacement>;
    abstract readonly align: Signal<PuiCellAlign>;
    /** Header group the column belongs to, `null` if none */
    abstract readonly group: Signal<string | null>;
    /** Whether the header shows no visible label (e.g. the selection column) */
    abstract readonly hideHeaderLabel: Signal<boolean>;
}

/**
 * The layout a table renders with (`pui-table` or `pui-grid-table`). Parts, behavior directives and
 * toolbar/pagination components inject it to reach the core and to adapt their semantics to the layout.
 */
export abstract class PuiTableHost<TData = unknown> {
    abstract readonly core: TableCore<TData>;
    abstract readonly layout: 'table' | 'grid';
    /** Whether rows are interactive (selection, row click): `grid` instead of `table` semantics */
    abstract readonly interactive: Signal<boolean>;
    /** The column definition component of a column id */
    abstract columnDefinition(id: string): PuiColumnDefinition<TData> | undefined;
    /** The root element of the layout */
    abstract readonly element: HTMLElement;
    /** Rendered width in pixels of each displayed column, measured on the header cells */
    abstract readonly columnWidths: Signal<Readonly<Record<string, number>>>;
    /** Measures the rendered width of a column on the given element; returns the function that stops measuring */
    abstract observeColumnWidth(id: string, element: HTMLElement): () => void;
    /** CSS inset of a pinned column (sum of the widths of the pinned columns before it), `null` if not pinned */
    abstract stickyOffset(id: string): string | null;
    /** Whether the column is the innermost pinned column of its side (it shows the edge shadow) */
    abstract isPinnedEdge(id: string): boolean;
}

const INTERACTIVE_SELECTOR =
    'a[href], button, input, select, textarea, label, summary, [contenteditable=""], [contenteditable="true"], [role="button"], [role="checkbox"], [role="link"], [role="menuitem"], [tabindex]:not([tabindex="-1"])';

/** Whether the event comes from an interactive element inside `container` (not the container itself). */
export function isFromInteractiveElement(event: Event, container: HTMLElement): boolean {
    const target = event.target as Element | null;
    const interactive = target?.closest?.(INTERACTIVE_SELECTOR);
    return !!interactive && interactive !== container && container.contains(interactive);
}

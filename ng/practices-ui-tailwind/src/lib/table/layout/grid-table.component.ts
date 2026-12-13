import { NgTemplateOutlet } from '@angular/common';
import { PuiLayoutMotionDirective } from '../../common/layout-motion.directive';
import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    computed,
    contentChildren,
    DestroyRef,
    forwardRef,
    inject,
    signal,
} from '@angular/core';
import { PuiColumnResizeDirective } from '../behaviors/column-resize.directive';
import { PuiSelectableRowDirective } from '../behaviors/selectable-row.directive';
import { PuiSortHeaderDirective } from '../behaviors/sort-header.directive';
import { PuiStickyColumnDirective } from '../behaviors/sticky-column.directive';
import { COLUMN_SIZING } from '../core/features/column-sizing.feature';
import { TableColumnModel } from '../core/table-feature';
import { PuiCellComponent, PuiFooterCellComponent } from '../parts/cell.component';
import { PuiHeaderCellComponent } from '../parts/header-cell.component';
import { PuiHeaderRowComponent, PuiRowComponent } from '../parts/row.component';
import { PuiTableEmptyComponent } from '../status/table-empty.component';
import { PuiTableLoadingComponent } from '../status/table-loading.component';
import { PuiTableStatusComponent } from '../status/table-status.component';
import { PuiTableHost } from '../table-host';
import { PuiRowLayoutComponent, splitTracks } from './row-layout.component';
import { PuiTableLayoutBase } from './table-layout-base';

/** Where a cell sits in its row: CSS `grid-column` / `grid-row` and the tracks it covers */
export interface PuiGridPlacement {
    readonly gridColumn: string | null;
    readonly gridRow: string | null;
    /** First and last (exclusive) track; `null` when the cell is placed automatically */
    readonly tracks: readonly [number, number] | null;
}

/** A header group cell spanning the tracks of its columns */
export interface PuiGridHeaderGroup {
    readonly label: string;
    readonly gridColumn: string;
    readonly colIndex: number;
    readonly colSpan: number;
}

/**
 * Data table rendered as a CSS grid (`role="grid"` / `role="table"`): column sizes become grid tracks, rows are
 * subgrids, and a `pui-row-layout` can place the cells of a row in named areas over several lines, with spans,
 * header groups and responsive layouts per container width. Same columns, behaviors and state as `pui-table`.
 *
 * ```html
 * <pui-grid-table [data]="people" label="People">
 *     <pui-row-layout areas="'name city' 'notes notes'" />
 *     <pui-column name="name" label="Name" size="2fr" />
 *     <pui-column name="city" label="City" />
 *     <pui-column name="notes" label="Notes" />
 * </pui-grid-table>
 * ```
 */
@Component({
    selector: 'pui-grid-table',
    exportAs: 'puiGridTable',
    templateUrl: './grid-table.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: PuiTableHost, useExisting: forwardRef(() => PuiGridTableComponent) }],
    imports: [
        PuiLayoutMotionDirective,
        NgTemplateOutlet,
        PuiHeaderRowComponent,
        PuiRowComponent,
        PuiHeaderCellComponent,
        PuiCellComponent,
        PuiFooterCellComponent,
        PuiSortHeaderDirective,
        PuiColumnResizeDirective,
        PuiStickyColumnDirective,
        PuiSelectableRowDirective,
        PuiTableEmptyComponent,
        PuiTableLoadingComponent,
        PuiTableStatusComponent,
    ],
    host: {
        class: 'pui-grid-table',
        '[attr.data-busy]': 'core.busy() || null',
        '[attr.data-row-lines]': 'lineCount()',
    },
})
export class PuiGridTableComponent<TData = any> extends PuiTableLayoutBase<TData> {
    readonly layout = 'grid' as const;
    private readonly _sizing = this.core.use(COLUMN_SIZING);
    private readonly _containerWidth = signal(0);
    readonly containerWidth = this._containerWidth.asReadonly();

    protected readonly rowLayouts = contentChildren(PuiRowLayoutComponent, { descendants: true });

    /** The row layout for the current width: the largest `minWidth` that fits, else the smallest */
    readonly activeLayout = computed(() => {
        const layouts = [...this.rowLayouts()].sort((a, b) => a.minWidth() - b.minWidth());
        const width = this._containerWidth();
        let active: PuiRowLayoutComponent | null = layouts[0] ?? null;
        for (const layout of layouts) {
            if (layout.minWidth() <= width) active = layout;
        }
        return active;
    });

    private _area(column: TableColumnModel<TData>): string {
        return this.columnDefinition(column.id)?.placement().area ?? column.id;
    }

    /** Displayed columns: all columns, or the ones the row layout places */
    readonly columns = computed(() => {
        const layout = this.activeLayout();
        const columns = this.core.columns();
        if (!layout) return columns;
        const areas = layout.parsed().areas;
        return columns.filter((column) => areas.has(this._area(column)));
    });

    readonly lineCount = computed(() => this.activeLayout()?.parsed().lineCount ?? 1);
    readonly headerHidden = computed(() => this.activeLayout()?.header() === 'hidden');
    readonly cellLabels = computed(() => !!this.activeLayout()?.labels());

    readonly placements = computed(() => {
        const layout = this.activeLayout();
        const placements = new Map<string, PuiGridPlacement>();
        if (layout) {
            const areas = layout.parsed().areas;
            for (const column of this.columns()) {
                const bounds = areas.get(this._area(column))!;
                placements.set(column.id, {
                    gridColumn: `${bounds.colStart} / ${bounds.colEnd}`,
                    gridRow: `${bounds.rowStart} / ${bounds.rowEnd}`,
                    tracks: [bounds.colStart, bounds.colEnd],
                });
            }
            return placements;
        }
        let track = 1;
        for (const column of this.columns()) {
            const placement = this.columnDefinition(column.id)?.placement() ?? {};
            const colSpan = placement.colSpan ?? 1;
            const rowSpan = placement.rowSpan ?? 1;
            const start = placement.colStart ?? track;
            placements.set(column.id, {
                gridColumn:
                    placement.colStart !== undefined
                        ? `${placement.colStart} / span ${colSpan}`
                        : colSpan > 1
                          ? `span ${colSpan}`
                          : null,
                gridRow:
                    placement.rowStart !== undefined
                        ? `${placement.rowStart} / span ${rowSpan}`
                        : rowSpan > 1
                          ? `span ${rowSpan}`
                          : null,
                tracks: [start, start + colSpan],
            });
            track = start + colSpan;
        }
        return placements;
    });

    placement(column: TableColumnModel<TData>): PuiGridPlacement | undefined {
        return this.placements().get(column.id);
    }

    /** Columns that own exactly one track: their size is the track size, resizing resizes the track */
    private readonly _trackOwners = computed(() => {
        const owners = new Map<number, string>();
        for (const column of this.columns()) {
            const tracks = this.placement(column)?.tracks;
            if (tracks && tracks[1] - tracks[0] === 1 && !owners.has(tracks[0])) owners.set(tracks[0], column.id);
        }
        return owners;
    });

    /** `grid-template-columns` of the table */
    readonly tracks = computed(() => {
        const layout = this.activeLayout();
        const owners = this._trackOwners();
        if (!layout) {
            return this.columns()
                .map((column) => this._sizing.cssSize(column.id))
                .join(' ');
        }
        const defined = splitTracks(layout.columns() ?? '');
        const count = Math.max(layout.parsed().trackCount, defined.length);
        return Array.from({ length: count }, (_, index) => {
            const owner = owners.get(index + 1);
            const resized = owner !== undefined ? this._sizing.size(owner) : undefined;
            if (resized !== undefined) return `${resized}px`;
            if (defined[index]) return defined[index];
            return owner !== undefined ? this._sizing.cssSize(owner) : 'minmax(0, 1fr)';
        }).join(' ');
    });

    readonly headerGroups = computed<readonly PuiGridHeaderGroup[]>(() => {
        const groups = new Map<string, [number, number]>();
        for (const column of this.columns()) {
            const label = this.columnDefinition(column.id)?.group();
            const tracks = this.placement(column)?.tracks;
            if (!label || !tracks) continue;
            const range = groups.get(label);
            groups.set(label, range ? [Math.min(range[0], tracks[0]), Math.max(range[1], tracks[1])] : [...tracks]);
        }
        return [...groups].map(([label, [start, end]]) => ({
            label,
            gridColumn: `${start} / ${end}`,
            colIndex: start,
            colSpan: end - start,
        }));
    });

    protected headerRowCount(): number {
        return this.headerGroups().length ? 2 : 1;
    }

    /** `aria-colindex` of a column: its position in the displayed columns (cells may be placed elsewhere) */
    colIndex(column: TableColumnModel<TData>): number {
        return this.columns().indexOf(column) + 1;
    }

    protected sortId(column: TableColumnModel<TData>): string | null {
        return column.def.sortable ? column.id : null;
    }

    /** Resizable when the column owns a track */
    protected resizeId(column: TableColumnModel<TData>): string | null {
        if (!column.def.resizable) return null;
        const tracks = this.placement(column)?.tracks;
        return !tracks || tracks[1] - tracks[0] === 1 ? column.id : null;
    }

    constructor() {
        super();
        const destroyRef = inject(DestroyRef);
        afterNextRender(() => {
            if (typeof ResizeObserver === 'undefined') return;
            const observer = new ResizeObserver(([entry]) =>
                this._containerWidth.set(Math.round(entry.contentRect.width)),
            );
            observer.observe(this.element);
            destroyRef.onDestroy(() => observer.disconnect());
        });
    }
}

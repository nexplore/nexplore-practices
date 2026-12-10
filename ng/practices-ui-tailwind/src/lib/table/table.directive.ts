import {
    booleanAttribute,
    computed,
    contentChildren,
    Directive,
    forwardRef,
    inject,
    input,
    signal,
} from '@angular/core';
import { PuiTableColumnDefDirective } from './column-def/table-column-def.directive';
import { PuiTableViewSourceDirective } from './data-source/table-view-source.directive';
import { PuiTableHeadDirective } from './head/table-head.directive';

/**
 * Composable root directive for a semantic HTML `<table>`.
 *
 * Compose with `thead[puiTableHeader]`, `tbody[puiTableBody]`, `tfoot[puiTableFooter]`,
 * `tr[puiTableRow]`, `th[puiTableHead]`, `td[puiTableCell]`, sorting (`pui-table-sort`),
 * column definitions (`[puiTableColumnDef]`), selection (`[puiSelection]`), and pagination.
 */
@Directive({
    selector: 'table[puiTable]',
    exportAs: 'puiTable',
    host: {
        class: 'border-collapse border-spacing-0 transition-all duration-150',
        '[class.grid]': 'useGridLayout()',
        '[class.animate-pulse]': 'busy() && showBusyAnimation()',
        '[attr.role]': 'effectiveRole()',
        '[style.--pui-table-cols-template]': 'gridColsTemplate()',
    },
})
export class PuiTableDirective {
    private readonly _viewSource = inject(PuiTableViewSourceDirective, { optional: true });
    private readonly _roleOverride = signal<string | null>(null);

    readonly role = input<string>('table');

    readonly showBusyAnimation = input(true, { transform: booleanAttribute });

    /**
     * Renders the table using CSS grid with subgrid rows instead of the default HTML table layout,
     * allowing the table to scroll inside a fixed-height container (such as a modal) with sticky header/footer.
     *
     * Column tracks come from `th[puiTableHead]`'s `size` input (falling back to Tailwind width classes or `'auto'`),
     * and can be overridden with `grid-cols-*` classes on the table.
     */
    readonly useGridLayout = input(false, { transform: booleanAttribute });

    /** Makes `thead[puiTableHeader]` stick to the top of the scroll container. */
    readonly useStickyHeader = input(false, { transform: booleanAttribute });

    /** Makes `tfoot[puiTableFooter]` / `[puiTableFooter]` stick to the bottom of the scroll container. */
    readonly useStickyFooter = input(false, { transform: booleanAttribute });

    readonly columnDefs = contentChildren(PuiTableColumnDefDirective, { descendants: true });

    private readonly _heads = contentChildren<PuiTableHeadDirective>(
        forwardRef(() => PuiTableHeadDirective),
        { descendants: true },
    );

    /** Computed CSS `grid-template-columns` value when `useGridLayout` is enabled. */
    readonly gridColsTemplate = computed<string | null>(() => {
        if (!this.useGridLayout()) {
            return null;
        }
        const heads = this._heads();
        return heads.length > 0 ? heads.map((h) => h.gridSize()).join(' ') : 'auto';
    });

    readonly columnDefsMap = computed(() => {
        const map = new Map<string, PuiTableColumnDefDirective>();
        for (const def of this.columnDefs()) {
            map.set(def.name(), def);
        }
        return map;
    });

    /** Effective ARIA role (`grid` when overridden by selection, otherwise the `role` input). */
    readonly effectiveRole = computed(() => {
        const role = this.role();
        const override = this._roleOverride();
        if (override && (role === 'table' || role === 'grid')) {
            return override;
        }
        return role;
    });

    /** Whether the connected view source is busy. */
    readonly busy = computed(() => this._viewSource?.busy() ?? false);

    /** @internal Used by feature directives (e.g. table selection) to switch between `table` and `grid` roles. */
    setRoleOverride(role: string | null) {
        this._roleOverride.set(role);
    }

    /** Looks up a column definition by name. */
    getColumnDef(name: string): PuiTableColumnDefDirective | undefined {
        return this.columnDefsMap().get(name);
    }

    /** Resolves an ordered list of column names to their declared `PuiTableColumnDefDirective` instances. */
    resolveColumns(names: readonly string[]): PuiTableColumnDefDirective[] {
        const defs = this.columnDefsMap();
        const resolved: PuiTableColumnDefDirective[] = [];
        for (const name of names) {
            const def = defs.get(name);
            if (def) {
                resolved.push(def);
            }
        }
        return resolved;
    }
}

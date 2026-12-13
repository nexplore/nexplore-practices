import { computed, Directive, inject, input } from '@angular/core';
import { PuiTableHost } from '../table-host';

/**
 * Keeps a cell of a pinned column in view while the table scrolls horizontally (`position: sticky`). The side comes
 * from the column's pinning (`pinned` on the column or the `COLUMN_PINNING` state); the offset is the width of the
 * pinned columns before it. The layouts put it on every header cell, cell and footer cell.
 */
@Directive({
    selector: '[puiStickyColumn]',
    host: {
        '[attr.data-pinned]': 'side()',
        '[attr.data-pinned-edge]': 'edge() || null',
        '[style.inset-inline-start]': 'side() === "start" ? offset() : null',
        '[style.inset-inline-end]': 'side() === "end" ? offset() : null',
    },
})
export class PuiStickyColumnDirective {
    private readonly _host = inject(PuiTableHost);

    /** Column id; empty or `null` leaves the cell unpinned */
    readonly puiStickyColumn = input<string | null | undefined>(undefined);

    readonly side = computed(() => {
        const id = this.puiStickyColumn();
        return id ? (this._host.core.columns().find((column) => column.id === id)?.pinned ?? null) : null;
    });
    readonly offset = computed(() => {
        const id = this.puiStickyColumn();
        return id && this.side() ? this._host.stickyOffset(id) : null;
    });
    readonly edge = computed(() => {
        const id = this.puiStickyColumn();
        return !!id && !!this.side() && this._host.isPinnedEdge(id);
    });
}

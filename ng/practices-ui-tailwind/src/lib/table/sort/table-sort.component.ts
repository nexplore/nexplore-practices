import {
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    effect,
    inject,
    input,
    model,
    untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { OrderDirection } from '@nexplore/practices-ui';
import { TranslateService } from '@ngx-translate/core';
import { merge } from 'rxjs';
import { PuiIconArrowComponent } from '../../icons/icon-arrow.component';
import { PuiIconSpinnerComponent } from '../../icons/icon-spinner.component';
import { PuiTableViewSourceDirective } from '../data-source/table-view-source.directive';
import { PuiTableHeadDirective } from '../head/table-head.directive';
import { TableColumnItem } from '../table-view-source';
import { sortDirToAriaSort, sortDirToIconDir, sortDirToLabelKey, translateTableColumnLabel } from './table-sort.util';

/**
 * Sortable column trigger placed inside a `th[puiTableHead]`.
 *
 * Works both connected to a `TableViewSource` (pass a `TableColumnItem` or field name to `[column]`)
 * and standalone with two-way `[(sortDirection)]`. Synchronizes `aria-sort` on the enclosing `th[puiTableHead]`.
 */
@Component({
    selector: 'pui-table-sort',
    exportAs: 'puiTableSort',
    templateUrl: './table-sort.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconArrowComponent, PuiIconSpinnerComponent],
    host: {
        class: 'pui-table-sort',
    },
})
export class PuiTableSortButtonComponent {
    private readonly _head = inject(PuiTableHeadDirective, { optional: true });
    private readonly _viewSource = inject(PuiTableViewSourceDirective, { optional: true });
    private readonly _translate = inject(TranslateService);
    private readonly _destroyRef = inject(DestroyRef);

    /**
     * A `TableColumnItem` from `TableViewSource.columns`, a field name string, or omitted for standalone sorting.
     */
    readonly column = input<TableColumnItem<unknown> | string | undefined>(undefined);

    /** Explicit sortable override. Defaults to the column item's `sortable` flag, or `true` when omitted. */
    readonly sortable = input<boolean | undefined, unknown>(undefined, {
        transform: (value: unknown) => (value === undefined ? undefined : booleanAttribute(value)),
    });

    /** Two-way bindable sort direction for standalone sorting (also mirrors `TableViewSource` column sort). */
    readonly sortDirection = model<OrderDirection | null>(null);

    readonly columnLabel = input<string | undefined>(undefined);

    readonly orderingFieldName = input<string | undefined>(undefined);

    /** Alignment override; defaults to the enclosing `th[puiTableHead]` alignment. */
    readonly align = input<'center' | 'right' | 'left' | undefined>(undefined);

    private readonly _ownColumnItem: TableColumnItem<unknown> = {};

    private readonly _translationsChange = toSignal(
        merge(this._translate.onLangChange, this._translate.onTranslationChange, this._translate.onDefaultLangChange),
    );

    private readonly _columnItem = computed<TableColumnItem<unknown> | null>(() => {
        const col = this.column();
        if (!col) {
            return null;
        }
        if (typeof col === 'string') {
            this._ownColumnItem.fieldName = col as keyof unknown;
            return this._ownColumnItem;
        }
        return col;
    });

    private readonly _resolvedColumn = computed<TableColumnItem<unknown> | null>(
        () => {
            const item = this._columnItem();
            if (!item) {
                return null;
            }
            if (this._viewSource) {
                this._viewSource.columns();
                return this._viewSource.getColumn(item) ?? item;
            }
            return item;
        },
        { equal: () => false },
    );

    readonly effectiveAlign = computed(() => this.align() ?? this._head?.align() ?? 'left');

    readonly isSortable = computed(() => {
        const explicit = this.sortable();
        if (explicit !== undefined) {
            return explicit;
        }
        const resolved = this._resolvedColumn();
        if (resolved && resolved.sortable !== undefined) {
            return !!resolved.sortable;
        }
        return true;
    });

    readonly currentSortDir = computed<OrderDirection | null>(() => {
        const resolved = this._resolvedColumn();
        if (resolved && this._viewSource) {
            return resolved.sortDir ?? null;
        }
        return this.sortDirection();
    });

    readonly busy = computed(() => !!this._viewSource?.busy());

    readonly iconDir = computed(() => sortDirToIconDir(this.currentSortDir()));

    readonly ariaSort = computed(() => sortDirToAriaSort(this.currentSortDir()));

    readonly label = computed(() => {
        this._translationsChange();
        const explicit = this.columnLabel();
        if (explicit !== undefined) {
            return explicit;
        }
        const resolved = this._resolvedColumn();
        if (!resolved) {
            return '';
        }
        const prefix =
            this._viewSource?.columnTranslationPrefix() ||
            this._viewSource?.currentTableViewSource()?.columnTranslationPrefix;
        return translateTableColumnLabel(resolved, this._translate, prefix) ?? '';
    });

    readonly clickToSortLabel = computed(() => {
        this._translationsChange();
        const labelKey = sortDirToLabelKey(
            this.currentSortDir() === OrderDirection.Asc ? OrderDirection.Desc : OrderDirection.Asc,
        );
        return this.isSortable() && labelKey
            ? this._translate.instant('Practices.Labels_Table_ClickToSort', {
                  dir: this._translate.instant(labelKey),
              })
            : '';
    });

    constructor() {
        if (this._head) {
            this._head.registerSortState(this.ariaSort);
            this._destroyRef.onDestroy(() => this._head?.registerSortState(null));
        }

        effect(() => {
            const col = this._columnItem();
            const sortable = this.sortable();
            if (col && this._viewSource && sortable !== undefined) {
                untracked(() => this._viewSource?.patchColumn(col, { sortable }));
            }
        });

        effect(() => {
            const col = this._columnItem();
            const columnLabel = this.columnLabel();
            if (col && this._viewSource && columnLabel !== undefined) {
                untracked(() => this._viewSource?.patchColumn(col, { columnLabel }));
            }
        });

        effect(() => {
            const col = this._columnItem();
            const orderingFieldName = this.orderingFieldName();
            if (col && this._viewSource && orderingFieldName !== undefined) {
                untracked(() => this._viewSource?.patchColumn(col, { orderingFieldName }));
            }
        });
    }

    toggleDir() {
        if (!this.isSortable()) {
            return;
        }
        const nextDir = this.currentSortDir() === OrderDirection.Desc ? OrderDirection.Asc : OrderDirection.Desc;
        const col = this._columnItem();
        if (col && this._viewSource) {
            this._viewSource.patchColumn(col, { sortable: true, sortDir: nextDir });
            this._viewSource.triggerInteractionEvent({ type: 'sort' });
        }
        this.sortDirection.set(nextDir);
    }
}

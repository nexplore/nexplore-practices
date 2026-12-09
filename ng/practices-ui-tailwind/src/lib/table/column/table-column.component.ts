import {
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    ElementRef,
    inject,
    input,
    untracked,
    viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { OrderDirection } from '@nexplore/practices-ui';
import { TranslateService } from '@ngx-translate/core';
import { merge } from 'rxjs';

import { PuiIconArrowComponent } from '../../icons/icon-arrow.component';
import { PuiIconSpinnerComponent } from '../../icons/icon-spinner.component';
import { TableColumnItem } from '../table-view-source';
import { PuiTableComponent } from '../table.component';
import {
    combineTranslationPrefixAndKey,
    sortDirToAriaSort,
    sortDirToIconDir,
    sortDirToLabelKey,
} from './table-column.util';

@Component({
    selector: 'pui-table-column',
    templateUrl: './table-column.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconArrowComponent, PuiIconSpinnerComponent],
    host: {
        class: 'group table-cell border-b align-bottom font-medium leading-tight',
        role: 'columnheader',
        '[class.p-3]': '!noPadding()',
        '[attr.aria-sort]': 'ariaSort()',
    },
})
export class PuiTableColumnComponent {
    private readonly _table = inject(PuiTableComponent);
    private readonly _translate = inject(TranslateService);

    /** The element wrapping the projected content */
    readonly content = viewChild.required<ElementRef<HTMLElement>>('content');

    /** The table column item, either one of the view source (e.g. `tableViewSource.columns.name`) or a column definition object */
    readonly field = input<TableColumnItem<any> | undefined>(undefined);

    readonly fieldName = input<string | undefined>(undefined);

    readonly sortable = input<boolean | undefined, unknown>(undefined, {
        transform: (value: unknown) => (value === undefined ? undefined : booleanAttribute(value)),
    });

    readonly sortDir = input<OrderDirection | null | undefined>(undefined);

    readonly columnLabel = input<string | undefined>(undefined);

    readonly orderingFieldName = input<string | undefined>(undefined);

    readonly align = input<'center' | 'right' | 'left'>('left');

    readonly noPadding = input(false, { transform: booleanAttribute });

    private readonly _ownColumnItem: TableColumnItem<any> = {};

    /** The table column item represented by this component */
    readonly columnItem = computed<TableColumnItem<any>>(() => this.field() ?? this._ownColumnItem);

    // Re-evaluates translated labels when the language or the translations change
    private readonly _translationsChange = toSignal(
        merge(this._translate.onLangChange, this._translate.onTranslationChange, this._translate.onDefaultLangChange),
    );

    /**
     * The current state of the column. Notice: column items are mutated in place by the view source,
     * so this signal notifies on every change of the table columns (`equal: () => false`).
     */
    private readonly _column = computed(
        () => {
            this._table.columns();
            return this._table.getColumn(this.columnItem()) ?? this.columnItem();
        },
        { equal: () => false },
    );

    readonly isSortable = computed(() => !!this._column().sortable);

    readonly currentSortDir = computed(() => this._column().sortDir ?? null);

    readonly busy = this._table.busy;

    readonly iconDir = computed(() => sortDirToIconDir(this.currentSortDir()));

    readonly ariaSort = computed(() => sortDirToAriaSort(this.currentSortDir()));

    readonly label = computed(() => {
        this._translationsChange();
        return this._translateTableColumnLabel(this._column());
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
        // Notice: the effects are registered in the order the column properties need to be applied, and unset (`undefined`) inputs are ignored,
        // so that column definitions of the table view source are not overridden.
        this._patchColumnOnChange(this.fieldName, (fieldName) => ({ fieldName }));
        this._patchColumnOnChange(this.sortable, (sortable) => ({ sortable }));
        this._patchColumnOnChange(this.sortDir, (sortDir) => ({ sortDir }));
        this._patchColumnOnChange(this.columnLabel, (columnLabel) => ({ columnLabel }));
        this._patchColumnOnChange(this.orderingFieldName, (orderingFieldName) => ({ orderingFieldName }));
    }

    toggleDir() {
        if (this.isSortable()) {
            this.patchColumn({
                sortDir: this.currentSortDir() === OrderDirection.Desc ? OrderDirection.Asc : OrderDirection.Desc,
            });
            this._table.triggerInteractionEvent({ type: 'sort' });
        }
    }

    /** Patches the column item represented by this component */
    patchColumn(partialUpdate: Partial<TableColumnItem<any>>) {
        this._table.patchColumn(this.columnItem(), partialUpdate);
    }

    private _patchColumnOnChange<T>(
        value: () => T | undefined,
        toPartialUpdate: (value: T) => Partial<TableColumnItem<any>>,
    ) {
        effect(() => {
            const v = value();
            if (v !== undefined) {
                untracked(() => this.patchColumn(toPartialUpdate(v)));
            }
        });
    }

    private _translateTableColumnLabel(column: TableColumnItem<any>): string | undefined {
        if (column.columnLabel) {
            return column.columnLabel;
        }

        if (column.columnLabelKey) {
            return this._translate.instant(column.columnLabelKey, column.columnLabelKeyParams);
        }

        const fieldName = column.fieldName as string | undefined;
        const key = combineTranslationPrefixAndKey(
            this._table.columnTranslationPrefix() || this._table.currentTableViewSource()?.columnTranslationPrefix,
            fieldName,
        );
        return key ? this._translate.instant(key) : fieldName;
    }
}

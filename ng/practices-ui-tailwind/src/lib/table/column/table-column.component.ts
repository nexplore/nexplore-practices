import { AsyncPipe, NgClass } from '@angular/common';
import {
    AfterViewInit,
    booleanAttribute,
    ChangeDetectionStrategy,
    Component,
    effect,
    ElementRef,
    HostBinding,
    inject,
    input,
    untracked,
    viewChild,
} from '@angular/core';
import { DestroyService, OrderDirection } from '@nexplore/practices-ui';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { map, shareReplay, switchMap, takeUntil } from 'rxjs';

import { A11yModule } from '@angular/cdk/a11y';
import { PuiIconArrowComponent } from '../../icons/icon-arrow.component';
import { PuiIconSpinnerComponent } from '../../icons/icon-spinner.component';
import { setHostAttr, setHostClassNames } from '../../util/utils';
import { ClassNames } from '../constants';
import { TableColumnItem } from '../table-view-source';
import { PuiTableComponent } from '../table.component';
import {
    combineTranslationPrefixAndKey,
    sortDirToAriaSort,
    sortDirToIconDir,
    sortDirToLabelKey,
} from './table-column.util';

@Component({
    standalone: true,
    selector: 'pui-table-column',
    templateUrl: './table-column.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgClass, AsyncPipe, TranslateModule, PuiIconArrowComponent, PuiIconSpinnerComponent, A11yModule],
    providers: [DestroyService],
})
export class PuiTableColumnComponent implements AfterViewInit {
    private _table = inject(PuiTableComponent);
    private _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private _translate = inject(TranslateService);
    private _destroy$ = inject(DestroyService);

    @HostBinding('class')
    className = ClassNames.TABLE_COLUMN;

    @HostBinding('attr.role')
    role = 'columnheader';

    readonly content = viewChild.required<ElementRef<HTMLElement>>('contentWrapper');

    private _column: TableColumnItem<any> | null = null;

    readonly field = input<TableColumnItem<any> | string | undefined>(undefined);

    readonly fieldName = input<string | number | symbol | undefined>(undefined);

    readonly sortable = input<boolean | undefined, unknown>(undefined, {
        transform: (value: unknown) => (value === undefined ? undefined : booleanAttribute(value)),
    });

    readonly sortDir = input<OrderDirection | null | undefined>(undefined);

    readonly columnLabel = input<string | undefined>(undefined);

    readonly orderingFieldName = input<string | undefined>(undefined);

    readonly align = input<'center' | 'right' | 'left'>('left');

    readonly noPadding = input(false, { transform: booleanAttribute });

    /** The table column item represented by this component */
    get columnItem(): TableColumnItem<any> {
        if (!this._column) {
            this._column = {};
        }
        return this._column;
    }

    private _column$ = this._table.columns$.pipe(
        map((_) => (this._column ? this._table.getColumn(this._column) : this.columnItem)),
        shareReplay({ refCount: true, bufferSize: 1 }),
    );

    readonly label$ = this._column$.pipe(map((column) => this._translateTableColumnLabel(column)));

    readonly busy$ = this._table.tableViewSource$.pipe(switchMap((s) => s.busy$));

    readonly iconDir$ = this._column$.pipe(map((column) => sortDirToIconDir(column?.sortDir)));

    readonly sortDirLabel$ = this._column$.pipe(map((column) => this._translateSortDirLabel(column)));

    readonly clickToSortLabel$ = this._column$.pipe(map((column) => this._translateClickToSortLabel(column)));

    constructor() {
        // Notice: the effects are registered in the order the column properties need to be applied, and unset (`undefined`) inputs are ignored,
        // so that column definitions of the table view source are not overridden.
        effect(() => {
            const value = this.field();
            untracked(() => {
                if (typeof value === 'string') {
                    this._patchColumn({ fieldName: value });
                } else if (typeof value === 'object') {
                    this._column = value;
                }
            });
        });
        this._patchColumnOnChange(this.fieldName, (fieldName) => ({ fieldName: fieldName as string }));
        this._patchColumnOnChange(this.sortable, (sortable) => ({ sortable }));
        this._patchColumnOnChange(this.sortDir, (sortDir) => ({ sortDir }));
        this._patchColumnOnChange(this.columnLabel, (columnLabel) => ({ columnLabel }));
        this._patchColumnOnChange(this.orderingFieldName, (orderingFieldName) => ({ orderingFieldName }));
    }

    ngAfterViewInit(): void {
        setHostClassNames(
            {
                ['text-center']: this.align() === 'center',
                ['text-right']: this.align() === 'right',
                ['text-left']: this.align() === 'left',
            },
            this.content(),
        );

        setHostClassNames(
            {
                ['p-3']: !this.noPadding(),
            },
            this._elementRef,
        );

        this._column$.pipe(takeUntil(this._destroy$)).subscribe((column) => {
            const ariaSort = sortDirToAriaSort(column?.sortDir);
            setHostAttr('aria-sort', ariaSort ?? false, this._elementRef);
        });
    }

    toggleDir() {
        const column = this.columnItem;
        if (column.sortable) {
            this._patchColumn({
                sortDir: column.sortDir === OrderDirection.Desc ? OrderDirection.Asc : OrderDirection.Desc,
            });
            this._table.triggerInteractionEvent({ type: 'sort' });
        }
    }

    private _patchColumnOnChange<T>(
        value: () => T | undefined,
        toPartialUpdate: (value: T) => Partial<TableColumnItem<any>>,
    ) {
        effect(() => {
            const v = value();
            if (v !== undefined) {
                untracked(() => this._patchColumn(toPartialUpdate(v)));
            }
        });
    }

    private _patchColumn(partialUpdate: Partial<TableColumnItem<any>>) {
        this._table?.patchColumn(this.columnItem, partialUpdate);
    }

    private _translateTableColumnLabel(column: TableColumnItem<any> | undefined) {
        if (this._column?.columnLabel) {
            return this._column.columnLabel;
        } else if (this._column?.columnLabelKey) {
            return this._translate.instant(this._column.columnLabelKey, this._column.columnLabelKeyParams);
        } else {
            const key = combineTranslationPrefixAndKey(
                this._table.columnTranslationPrefix() ?? this._table.currentTableViewSource?.columnTranslationPrefix,
                column?.fieldName as string | undefined,
            );

            if (key) {
                return this._translate.instant(key);
            } else {
                return this._column?.fieldName;
            }
        }
    }

    private _translateSortDirLabel(column: TableColumnItem<any> | undefined): string | null {
        const labelKey = sortDirToLabelKey(column?.sortDir);
        return labelKey ? this._translate.instant(labelKey) : null;
    }

    private _translateClickToSortLabel(column: TableColumnItem<any> | undefined): string {
        const labelKey = sortDirToLabelKey(
            column?.sortDir === OrderDirection.Asc ? OrderDirection.Desc : OrderDirection.Asc,
        );
        return column?.sortable && labelKey
            ? this._translate.instant('Practices.Labels_Table_ClickToSort', {
                  dir: this._translate.instant(labelKey),
              })
            : '';
    }
}

import { AsyncPipe, NgClass } from '@angular/common';
import {
    AfterViewInit,
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    HostBinding,
    Input,
    OnInit,
    Renderer2,
    ViewChild,
} from '@angular/core';
import { DestroyService, OrderDirection } from '@nexplore/practices-ui';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { BehaviorSubject, combineLatest, map, shareReplay, Subscription, switchMap, takeUntil } from 'rxjs';

import { A11yModule } from '@angular/cdk/a11y';
import { PuibeIconArrowComponent } from '../../icons/icon-arrow.component';
import { IconSize } from '../../icons/icon.interface';
import { PuibeIconSpinnerComponent } from '../../icons/icon-spinner.component';
import { setHostAttr, setHostClassNames } from '../../util/utils';
import { ClassNames } from '../constants';
import { TableColumnItem } from '../table-view-source';
import { PuibeTableComponent } from '../table.component';
import {
    combineTranslationPrefixAndKey,
    sortDirToAriaSort,
    sortDirToIconDir,
    sortDirToLabelKey,
} from './table-column.util';
import { computedPipe, subscriptionEffect } from '@nexplore/practices-ng-signals';

@Component({
    standalone: true,
    selector: 'puibe-table-column',
    templateUrl: './table-column.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgClass, AsyncPipe, TranslateModule, PuibeIconArrowComponent, PuibeIconSpinnerComponent, A11yModule],
    providers: [DestroyService],
})
export class PuibeTableColumnComponent implements TableColumnItem<any>, OnInit, AfterViewInit {
    readonly IconSize = IconSize;

    private _column: TableColumnItem<any>;
    /** The values set by inputs (e.g. `sortable` or `columnLabel`), which are applied to the column. */
    private _inputValues: Partial<TableColumnItem<any>> = {};
    private _initialized = false;
    private readonly _columnChangeSubject = new BehaviorSubject<TableColumnItem<any> | undefined>(undefined);

    @HostBinding('class')
    public className = ClassNames.TABLE_COLUMN;

    @HostBinding('attr.role')
    public role = 'columnheader';

    @ViewChild('button', { static: true }) protected button: ElementRef<HTMLElement>;

    @ViewChild('contentWrapper', { static: false }) public content: ElementRef<HTMLElement>;

    @Input()
    set field(value: TableColumnItem<any> | string | undefined) {
        if (typeof value === 'string') {
            this.fieldName = value;
        } else if (typeof value === 'object') {
            // `null` unbinds the column: the getter of `field` then returns a new placeholder.
            this._column = value;
            if (this._initialized && value) {
                this._applyInputValuesToBoundColumn(value);
            }
            this._columnChangeSubject.next(value ?? undefined);
        }
    }

    get field(): TableColumnItem<any> {
        if (!this._column) {
            this._column = {};
        }
        return this._column;
    }

    @Input()
    set fieldName(val: string | number | symbol) {
        if (typeof val === 'object') {
            val = (val as TableColumnItem<any>).fieldName;
        }

        this.patchColumnInputs({ fieldName: val });
    }

    @Input()
    set sortable(val: boolean) {
        this.patchColumnInputs({ sortable: val });
    }

    @Input()
    set sortDir(val: OrderDirection) {
        this.patchColumnInputs({ sortDir: val });
    }

    @Input()
    set columnLabel(val: string) {
        this.patchColumnInputs({ columnLabel: val });
    }

    @Input()
    set orderingFieldName(val: string) {
        this.patchColumnInputs({ orderingFieldName: val });
    }

    @Input()
    align: 'center' | 'right' | 'left' = 'left';

    @Input() noPadding = false;

    private _column$ = combineLatest([this._table.columns$, this._columnChangeSubject]).pipe(
        map(([_, field]) => this._table.getColumn(field ?? this._column)),
        shareReplay({ refCount: true, bufferSize: 1 })
    );

    readonly label$ = this._column$.pipe(map((column) => this._translateTableColumnLabel(column)));

    readonly busy$ = this._table.tableViewSource$.pipe(switchMap((s) => s.busy$));

    readonly iconDir$ = this._column$.pipe(map((column) => sortDirToIconDir(column?.sortDir)));

    readonly sortDirLabel$ = this._column$.pipe(map((column) => this._translateSortDirLabel(column)));

    readonly clickToSortLabel$ = this._column$.pipe(map((column) => this._translateClickToSortLabel(column)));

    constructor(
        private _table: PuibeTableComponent,
        private _elementRef: ElementRef<HTMLElement>,
        private _translate: TranslateService,
        private _destroy$: DestroyService,
        _renderer: Renderer2
    ) {
        const sortableSignal = computedPipe(this._column$, map((column) => column?.sortable));
        subscriptionEffect(() => {
            const sortable = sortableSignal();
            // This is a workaround for accessibility reasons (if a element has a click handler, screen-reader emits "clickable", which we don't want, when its not sortable)
            if (sortable) {
                const teardown = new Subscription();
                teardown.add(
                    _renderer.listen(this.button.nativeElement, 'click', () => {
                        this.toggleDir();
                    })
                );

                teardown.add(
                    _renderer.listen(this.button.nativeElement, 'keydown', (ev) => {
                        if (ev.key === 'Enter' || ev.key === '') {
                            ev.preventDefault();
                            this.toggleDir();
                        }
                    })
                );

                return teardown;
            }
        });
    }

    ngOnInit(): void {
        // The inputs are only applied once all of them are set, because Angular does not set them in the order of the
        // template (static attributes are set before property bindings). Otherwise the values set before `[field]` would
        // be patched into a placeholder column, which would remain in the columns and be lost for the bound column.
        this._initialized = true;
        this._patchColumn(this._definedInputValues());
    }

    /**
     * Patches the column with values of inputs, of `puibe-table-column` itself or of a directive on it.
     * The values are kept and applied again when another column object is bound to `[field]`, except `sortDir`.
     */
    patchColumnInputs(partialUpdate: Partial<TableColumnItem<any>>) {
        this._inputValues = { ...this._inputValues, ...partialUpdate };
        if (this._initialized) {
            this._patchColumn(partialUpdate);
        }
    }

    ngAfterViewInit(): void {
        // TODO (Api smell): All inputs like align, noPadding, and sortable can technically be set dynamically, but this implementation in init handler does not support it. Refactor to signal based approach.
        setHostClassNames(
            {
                ['text-center']: this.align === 'center',
                ['text-right']: this.align === 'right',
                ['text-left']: this.align === 'left',
            },
            this.content
        );

        setHostClassNames(
            {
                ['p-3']: !this.noPadding,
            },
            this._elementRef
        );

        this._column$.pipe(takeUntil(this._destroy$)).subscribe((column) => {
            setHostAttr('aria-sort', sortDirToAriaSort(column?.sortDir), this._elementRef);
        });
    }

    toggleDir() {
        if (this.field.sortable) {
            // Not via the `sortDir` input: a sort by the user is not an input value.
            this._patchColumn({
                sortDir: this.field.sortDir === OrderDirection.Desc ? OrderDirection.Asc : OrderDirection.Desc,
            });
            this._table.triggerInteractionEvent({ type: 'sort' });
        }
    }

    private _patchColumn(partialUpdate: Partial<TableColumnItem<any>>) {
        if (Object.keys(partialUpdate).length > 0) {
            this._table?.patchColumn(this.field, partialUpdate);
        }
    }

    /**
     * Applies the values of the inputs to a column object, which is bound to `[field]` after the initialization.
     * - Without `sortDir`: it would bring back the sort of the input and reset the sort, which the user chose on another column.
     * - Without inputs bound to `undefined`: they would remove the values of the bound column.
     * - A column, which the table does not know, is not added to the columns of the table, but only gets the values.
     */
    private _applyInputValuesToBoundColumn(column: TableColumnItem<any>) {
        const { sortDir: _sortDir, ...values } = this._definedInputValues();
        if (Object.keys(values).length === 0) {
            return;
        }

        if (this._table?.findColumn(column)) {
            this._table.patchColumn(column, values);
        } else {
            Object.assign(column, values);
        }
    }

    private _definedInputValues(): Partial<TableColumnItem<any>> {
        return Object.fromEntries(Object.entries(this._inputValues).filter(([_, value]) => value !== undefined));
    }

    private _translateTableColumnLabel(column: TableColumnItem<any>) {
        // The values of the bound column come first: the view source may have another column object with the same fieldName,
        // which then has the values of the inputs.
        const field = this.field;
        const columnLabel = field.columnLabel || column.columnLabel;
        const labelKeySource = field.columnLabelKey ? field : column;
        if (columnLabel) {
            return columnLabel;
        } else if (labelKeySource.columnLabelKey) {
            return this._translate.instant(labelKeySource.columnLabelKey, labelKeySource.columnLabelKeyParams);
        } else {
            const key = combineTranslationPrefixAndKey(
                this._table.columnTranslationPrefix ?? this._table.tableViewSource?.columnTranslationPrefix,
                column.fieldName as string
            );

            if (key) {
                return this._translate.instant(key);
            } else {
                return field.fieldName;
            }
        }
    }

    private _translateSortDirLabel(column: TableColumnItem<any>): string | null {
        if (column?.sortDir === undefined || column?.sortDir === null) {
            return null;
        }

        return this._translate.instant(sortDirToLabelKey(column.sortDir));
    }

    private _translateClickToSortLabel(column: TableColumnItem<any>): any {
        return column?.sortable
            ? this._translate.instant('Practices.Labels_Table_ClickToSort', {
                  dir: this._translate.instant(
                      sortDirToLabelKey(
                          column?.sortDir === OrderDirection.Asc ? OrderDirection.Desc : OrderDirection.Asc
                      )
                  ),
              })
            : '';
    }
}

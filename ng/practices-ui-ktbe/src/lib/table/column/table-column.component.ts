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
        } else if (typeof value === 'object' && value !== null) {
            this._column = value;
            if (this._initialized) {
                // Apply the values of the other inputs to the new column too, so they don't get lost.
                this._patchColumn(this._inputValues);
            }
            this._columnChangeSubject.next(value);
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
        this._patchColumn(this._inputValues);
    }

    /**
     * Patches the column with values of inputs, of `puibe-table-column` itself or of a directive on it.
     * The values are kept and applied again when another column object is bound to `[field]`.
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
        if (this._column.sortable) {
            // Not via the `sortDir` input: a sort by the user is not an input value, which is applied to another bound column.
            this._patchColumn({
                sortDir: this._column.sortDir === OrderDirection.Desc ? OrderDirection.Asc : OrderDirection.Desc,
            });
            this._table.triggerInteractionEvent({ type: 'sort' });
        }
    }

    private _patchColumn(partialUpdate: Partial<TableColumnItem<any>>) {
        if (Object.keys(partialUpdate).length > 0) {
            this._table?.patchColumn(this.field, partialUpdate);
        }
    }

    private _translateTableColumnLabel(column: TableColumnItem<any>) {
        if (column.columnLabel) {
            return column.columnLabel;
        } else if (column.columnLabelKey) {
            return this._translate.instant(column.columnLabelKey, column.columnLabelKeyParams);
        } else {
            const key = combineTranslationPrefixAndKey(
                this._table.columnTranslationPrefix ?? this._table.tableViewSource?.columnTranslationPrefix,
                column.fieldName as string
            );

            if (key) {
                return this._translate.instant(key);
            } else {
                return column.fieldName;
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

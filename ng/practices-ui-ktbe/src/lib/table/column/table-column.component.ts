import { AsyncPipe, NgClass } from '@angular/common';
import {
    AfterViewInit,
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    HostBinding,
    Input,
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
import { ClassNames, CssGridSize } from '../constants';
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
export class PuibeTableColumnComponent implements TableColumnItem<any>, AfterViewInit {
    readonly IconSize = IconSize;

    private _column: TableColumnItem<any>;
    /** Whether `_column` was created by the getter of `field`, because no column object was bound (yet). */
    private _columnIsPlaceholder = false;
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
            if (!value && this._columnIsPlaceholder) {
                // No column yet (e.g. `[field]="column$ | async"`): keep the placeholder for the first bound column.
                this._columnChangeSubject.next(value);
                return;
            }

            const placeholder = this._columnIsPlaceholder ? this._column : undefined;
            this._column = value;
            this._columnIsPlaceholder = false;
            if (placeholder && value && placeholder !== value) {
                // Inputs set before `[field]` (e.g. static attributes, which Angular sets before property bindings)
                // were patched into the placeholder: they are moved to the bound column.
                this._table?.replacePlaceholderColumn(placeholder, value);
            }
            this._columnChangeSubject.next(value);
        }
    }

    get field(): TableColumnItem<any> {
        if (!this._column) {
            this._column = {};
            this._columnIsPlaceholder = true;
        }
        return this._column;
    }

    @Input()
    set fieldName(val: string | number | symbol) {
        if (typeof val === 'object') {
            val = (val as TableColumnItem<any>).fieldName;
        }

        this._table?.patchColumn(this.field, { fieldName: val });
    }

    @Input()
    set sortable(val: boolean) {
        this._table?.patchColumn(this.field, { sortable: val });
    }

    @Input()
    set sortDir(val: OrderDirection) {
        this._table?.patchColumn(this.field, { sortDir: val });
    }

    @Input()
    set columnLabel(val: string) {
        this._table?.patchColumn(this.field, { columnLabel: val });
    }

    @Input()
    set orderingFieldName(val: string) {
        this._table?.patchColumn(this.field, { orderingFieldName: val });
    }

    @Input()
    align: 'center' | 'right' | 'left' = 'left';

    @Input() noPadding = false;

    private _size: CssGridSize | undefined;

    /**
     * The size of the column, e.g. `'auto'`, `'1fr'`, `'8rem'` or `'minmax(8rem, 1fr)'`.
     *
     * If the table has `useGridLayout` enabled, it is used as the CSS grid track size of the column,
     * otherwise it is applied as the width of the column (values that are not valid widths, like `fr`, are ignored by the browser).
     */
    @Input()
    set size(value: CssGridSize | undefined) {
        this._size = value;
        this._table?.updateGridLayout();
    }

    get size() {
        return this._size;
    }

    @HostBinding('style.width')
    protected get widthStyle() {
        return this._table.useGridLayout ? null : (this._size ?? null);
    }

    @HostBinding('class.table-cell')
    @HostBinding('class.border-b')
    protected get isTableLayout() {
        return !this._table.useGridLayout;
    }

    /**
     * The CSS grid track size used for this column, if the table has `useGridLayout` enabled.
     * @internal
     */
    get gridSize(): string {
        return this._size ?? this._getFallbackGridSize();
    }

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
        const sortableSignal = computedPipe(
            this._column$,
            map((column) => column?.sortable)
        );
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
                        if (ev.key === 'Enter' || ev.key === ' ') {
                            ev.preventDefault();
                            this.toggleDir();
                        }
                    })
                );

                return teardown;
            }
        });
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
        const column = this._ownOrResolvedColumn(this._table.getColumn(this._column));
        if (column.sortable) {
            this.sortDir = column.sortDir === OrderDirection.Desc ? OrderDirection.Asc : OrderDirection.Desc;
            this._table.triggerInteractionEvent({ type: 'sort' });
        }
    }

    /**
     * Derives a grid track size from tailwind width classes, to make switching from the table to the grid layout more seamless.
     * TODO: Decide if we want to keep this, or require the `size` input (or native CSS grid styles) when using the grid layout.
     */
    private _getFallbackGridSize(): string {
        const classList = this._elementRef.nativeElement.classList;

        if (classList.contains('w-full')) {
            return '1fr';
        }

        const widthClass = Array.from(classList).find((c) => c.startsWith('w-'));

        if (widthClass?.includes('/')) {
            const [dividend, divisor] = widthClass.slice(2).split('/');
            const percentage = Math.floor((+dividend / +divisor) * 100);
            if (!isNaN(percentage)) {
                return `minmax(${percentage}%, 100%)`;
            }
        }

        if (widthClass) {
            return 'minmax(min-content, max-content)';
        }

        return 'auto';
    }

    /**
     * A placeholder (column defined by `field="..."`) is merged into the column of the view source with the same
     * field name: its values (e.g. `sortable`) are read from there. A bound column object is read as before.
     */
    private _ownOrResolvedColumn(resolvedColumn: TableColumnItem<any>): TableColumnItem<any> {
        return this._columnIsPlaceholder && resolvedColumn ? resolvedColumn : this._column;
    }

    private _translateTableColumnLabel(column: TableColumnItem<any>) {
        const ownColumn = this._ownOrResolvedColumn(column);
        if (ownColumn.columnLabel) {
            return ownColumn.columnLabel;
        } else if (ownColumn.columnLabelKey) {
            return this._translate.instant(ownColumn.columnLabelKey, ownColumn.columnLabelKeyParams);
        } else {
            const key = combineTranslationPrefixAndKey(
                this._table.columnTranslationPrefix ?? this._table.tableViewSource?.columnTranslationPrefix,
                column.fieldName as string
            );

            if (key) {
                return this._translate.instant(key);
            } else {
                return ownColumn.fieldName;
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

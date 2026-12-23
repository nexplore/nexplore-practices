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
import { TranslateService } from '@ngx-translate/core';
import {
    BehaviorSubject,
    combineLatest,
    distinctUntilChanged,
    map,
    Observable,
    of,
    shareReplay,
    Subscription,
    switchMap,
    takeUntil,
} from 'rxjs';

import { A11yModule } from '@angular/cdk/a11y';
import { PuibeIconArrowComponent } from '../../icons/icon-arrow.component';
import { IconSize } from '../../icons/icon.interface';
import { PuibeIconSpinnerComponent } from '../../icons/icon-spinner.component';
import { setHostAttr, setHostClassNames } from '../../util/utils';
import { ClassNames } from '../constants';
import { TableColumnItem } from '../table-view-source';
// eslint-disable-next-line import-x/no-cycle -- Angular parent/child pattern: the table components inject their parents and query their children at runtime (forwardRef).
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
    // In the `components` layer, so that utilities like `hidden` on the host override it (Tailwind 4 sorts `hidden` before `table-cell`).
    styles: '@layer components { :host { display: table-cell; } }',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgClass, AsyncPipe, PuibeIconArrowComponent, PuibeIconSpinnerComponent, A11yModule],
    providers: [DestroyService],
})
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: implemented interface of an exported component, see #161
export class PuibeTableColumnComponent implements TableColumnItem<any>, AfterViewInit {
    public readonly IconSize = IconSize;

    private _column: TableColumnItem<unknown>;
    /** Whether `_column` was created by the getter of `field`, because no column object was bound (yet). */
    private _columnIsPlaceholder = false;
    private readonly _columnChangeSubject = new BehaviorSubject<TableColumnItem<unknown> | undefined>(undefined);

    @HostBinding('class')
    public className = ClassNames.TABLE_COLUMN;

    @HostBinding('attr.role')
    public role = 'columnheader';

    @ViewChild('button', { static: true }) protected button: ElementRef<HTMLElement>;

    @ViewChild('contentWrapper', { static: false }) public content: ElementRef<HTMLElement>;

    @Input()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: input type, see #161
    public set field(value: TableColumnItem<any> | string | undefined) {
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

    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: input type, see #161
    public get field(): TableColumnItem<any> {
        if (!this._column) {
            this._column = {};
            this._columnIsPlaceholder = true;
        }
        return this._column;
    }

    @Input()
    public set fieldName(val: string | number | symbol) {
        if (typeof val === 'object') {
            val = (val as TableColumnItem<unknown>).fieldName;
        }

        this._table?.patchColumn(this.field, { fieldName: val });
    }

    @Input()
    public set sortable(val: boolean) {
        this._table?.patchColumn(this.field, { sortable: val });
    }

    @Input()
    public set sortDir(val: OrderDirection) {
        this._table?.patchColumn(this.field, { sortDir: val });
    }

    @Input()
    public set columnLabel(val: string) {
        this._table?.patchColumn(this.field, { columnLabel: val });
    }

    /**
     * Translation key of the column label, e.g. `<puibe-table-column columnLabelKey="Labels.Name" />`.
     * Use it instead of `translate`, which collides with the `translate` directive of ngx-translate.
     */
    @Input()
    public set columnLabelKey(val: string) {
        this._table?.patchColumn(this.field, { columnLabelKey: val });
    }

    /**
     * Interpolation parameters of the `columnLabelKey` translation.
     */
    @Input()
    public set columnLabelKeyParams(val: Record<string, unknown>) {
        this._table?.patchColumn(this.field, { columnLabelKeyParams: val });
    }

    @Input()
    public set orderingFieldName(val: string) {
        this._table?.patchColumn(this.field, { orderingFieldName: val });
    }

    @Input()
    public align: 'center' | 'right' | 'left' = 'left';

    @Input() public noPadding = false;

    private _column$ = combineLatest([this._table.columns$, this._columnChangeSubject]).pipe(
        map(([_, field]) => this._table.getColumn(field ?? this._column)),
        shareReplay({ refCount: true, bufferSize: 1 })
    );

    // `stream`, so that the label follows asynchronously loaded translations and language changes.
    public readonly label$ = this._column$.pipe(
        map((column) => this._getTableColumnLabelSource(column)),
        distinctUntilChanged((a, b) => a.text === b.text && a.key === b.key && a.params === b.params),
        switchMap(({ text, key, params }) =>
            key ? (this._translate.stream(key, params) as Observable<string>) : of(text)
        )
    );

    public readonly busy$ = this._table.tableViewSource$.pipe(switchMap((s) => s.busy$));

    public readonly iconDir$ = this._column$.pipe(map((column) => sortDirToIconDir(column?.sortDir)));

    public readonly sortDirLabel$ = this._column$.pipe(map((column) => this._translateSortDirLabel(column)));

    public readonly clickToSortLabel$ = this._column$.pipe(map((column) => this._translateClickToSortLabel(column)));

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

    public ngAfterViewInit(): void {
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

    public toggleDir() {
        const column = this._ownOrResolvedColumn(this._table.getColumn(this._column));
        if (column.sortable) {
            this.sortDir = column.sortDir === OrderDirection.Desc ? OrderDirection.Asc : OrderDirection.Desc;
            this._table.triggerInteractionEvent({ type: 'sort' });
        }
    }

    /**
     * A placeholder (column defined by `field="..."`) is merged into the column of the view source with the same
     * field name: its values (e.g. `sortable`) are read from there. A bound column object is read as before.
     */
    private _ownOrResolvedColumn(resolvedColumn: TableColumnItem<unknown>): TableColumnItem<unknown> {
        return this._columnIsPlaceholder && resolvedColumn ? resolvedColumn : this._column;
    }

    private _getTableColumnLabelSource(column: TableColumnItem<unknown> | undefined): {
        text?: string;
        key?: string;
        params?: Record<string, unknown>;
    } {
        const ownColumn = this._ownOrResolvedColumn(column) ?? column;
        if (ownColumn?.columnLabel) {
            return { text: ownColumn.columnLabel };
        } else if (ownColumn?.columnLabelKey) {
            return { key: ownColumn.columnLabelKey, params: ownColumn.columnLabelKeyParams };
        }

        const key = combineTranslationPrefixAndKey(
            this._table.columnTranslationPrefix ?? this._table.tableViewSource?.columnTranslationPrefix,
            column?.fieldName
        );
        return key ? { key } : { text: ownColumn?.fieldName };
    }

    private _translateSortDirLabel(column: TableColumnItem<unknown>): string | null {
        if (column?.sortDir === undefined || column?.sortDir === null) {
            return null;
        }

        return this._translate.instant(sortDirToLabelKey(column.sortDir));
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: the inferred type of the public clickToSortLabel$, see #161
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

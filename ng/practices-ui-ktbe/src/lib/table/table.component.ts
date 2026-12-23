import { AsyncPipe, NgClass, NgComponentOutlet, NgTemplateOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    forwardRef,
    HostBinding,
    Input,
    TemplateRef,
    Type,
} from '@angular/core';
import { DestroyService, StatusProgressOptions, StatusService } from '@nexplore/practices-ui';
import { TranslatePipe } from '@ngx-translate/core';
import { BehaviorSubject, combineLatest, filter, map, startWith, Subject, switchMap, takeUntil } from 'rxjs';
import { PuibeIconSpinnerComponent } from '../icons/icon-spinner.component';
import { setHostClassNames } from '../util/utils';
// eslint-disable-next-line import-x/no-cycle -- Angular parent/child pattern: the table components inject their parents and query their children at runtime (forwardRef).
import { PuibeTableColumnComponent } from './column/table-column.component';
import { ClassNames } from './constants';
import { PageService } from './pagination/page.service';
import { patchTableColumn, TableColumnItem, TableViewSource, TableViewSourceConfig } from './table-view-source';

export interface ColumnTemplate {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: property of an exported interface, see #161
    componentType?: Type<any>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: property of an exported interface, see #161
    template?: TemplateRef<any>;
    hideInRow?: boolean;
    hideInHeader?: boolean;
    noPadding?: boolean;
}

export type TableInteractionEvent =
    { type: 'sort' } | { type: 'page'; number: number } | { type: 'page-size'; number: number } | { type: 'filter' };

@Component({
    standalone: true,
    selector: 'puibe-table',
    templateUrl: './table.component.html',
    // In the `components` layer, so that utilities like `hidden` on the host override it (Tailwind 4 sorts `hidden` before `table`).
    styles: '@layer components { :host { display: table; } }',
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [PageService, DestroyService],
    imports: [
        NgClass,
        AsyncPipe,
        TranslatePipe,
        NgTemplateOutlet,
        NgComponentOutlet,
        PuibeIconSpinnerComponent,
        forwardRef(() => PuibeTableColumnComponent),
    ],
})
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: implemented interface of an exported component, see #161
export class PuibeTableComponent implements Partial<TableViewSourceConfig<any>> {
    private _beforeColumnTemplate = new BehaviorSubject<ColumnTemplate>(null);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: the inferred type of the public columns$, see #161
    private readonly _defaultTableColumnsSubject = new BehaviorSubject<Array<TableColumnItem<any>>>([]);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: the inferred type of the public tableViewSource getter and tableViewSource$, see #161
    private readonly _tableViewSourceSubject = new BehaviorSubject<TableViewSource<any>>(null);
    private readonly _interactionEventsSubject = new Subject<TableInteractionEvent>();
    private readonly _statusOptionsSubject = new BehaviorSubject<StatusProgressOptions>(null);

    @HostBinding('class')
    public readonly className = 'border-collapse border-spacing-0 transition-all duration-150';

    public readonly headerCellClassName = ClassNames.TABLE_COLUMN;

    @HostBinding('attr.role')
    @Input()
    public role = 'table';

    @Input()
    public columnTranslationPrefix: string;

    @Input()
    public set beforeColumnTemplate(value: ColumnTemplate) {
        this._beforeColumnTemplate.next(value);
    }

    @Input()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: input type, see #161
    public set tableViewSource(value: TableViewSource<any>) {
        // Static attributes of puibe-table-column are set before tableViewSource: merge them, keep the other columns.
        const defaults = this._defaultTableColumnsSubject.value;
        if (value && !value.columnsArray) {
            // No columns to keep (e.g. `columns = null`): use the default columns, as before.
            if (defaults.length) {
                value.columns = defaults;
            }
        } else if (value) {
            // Values `undefined` or `null` do not override the values of the view source (e.g. its default sort).
            defaults.forEach((column) => value.patchColumn(column, withoutNullValues(column)));
        }
        this._tableViewSourceSubject.next(value);
    }

    public get tableViewSource() {
        return this._tableViewSourceSubject.value;
    }

    /**
     * Options for the status service, specifiying how `tableViewSource` is registered.
     */
    @Input()
    public set statusOptions(value: StatusProgressOptions) {
        this._statusOptionsSubject.next(value);
    }

    @Input()
    public showBusyAnimation = true;

    @Input()
    public noItemsMessage: string | undefined = undefined;

    public readonly beforeColumnTemplate$ = this._beforeColumnTemplate.asObservable();

    public readonly tableViewSource$ = combineLatest([this._tableViewSourceSubject, this._statusOptionsSubject]).pipe(
        filter(([viewSource, _]) => !!viewSource),
        switchMap(([viewSource, options]) => this._statusService.registerListViewSource$(viewSource, options)) // TODO: List view source should auto register using fluent builder api
    );

    public readonly columns$ = combineLatest([
        this.tableViewSource$.pipe(
            switchMap((s) => s.columnsArray$), // Make sure we have the latest version of the columns
            startWith(null) // We need to start with null, so that the default value below will be used as a fallback
        ),
        this._defaultTableColumnsSubject.asObservable(),
    ]).pipe(map(([cur, def]) => cur ?? def ?? []));

    public readonly busy$ = this.tableViewSource$.pipe(switchMap((s) => s.busy$));

    public readonly noItems$ = this.tableViewSource$.pipe(
        switchMap((s) => s.pageData$),
        map((pageData) => !pageData?.length),
        startWith(undefined)
    );

    public readonly busyAndNoItems$ = combineLatest([this.busy$, this.noItems$]).pipe(
        map(([busy, noItems]) => busy && (noItems || noItems === undefined))
    );

    public readonly itemsCount$ = this.tableViewSource$.pipe(
        switchMap((s) => s.pageData$),
        map((pageData) => pageData?.length),
        startWith(undefined)
    );

    public readonly eventNotificationTranslationKeys$ = this._interactionEventsSubject.pipe(
        map((event) => {
            switch (event.type) {
                case 'sort':
                    return { key: 'Practices.Labels_Table_Notification_Sort', ...event };
                case 'page':
                    return { key: 'Practices.Labels_Table_Notification_Page', ...event };
                case 'page-size':
                    return { key: 'Practices.Labels_Table_Notification_PageSize', ...event };
                case 'filter':
                    return { key: 'Practices.Labels_Table_Notification_Filter', ...event };
            }
        })
    );

    constructor(
        private _destroy$: DestroyService,
        private _elementRef: ElementRef<HTMLElement>,
        private _statusService: StatusService
    ) {
        this.busy$.pipe(takeUntil(this._destroy$)).subscribe((busy) => {
            setHostClassNames(
                {
                    'animate-pulse': busy && this.showBusyAnimation,
                },
                this._elementRef
            );
        });

        this.tableViewSource$
            .pipe(
                switchMap((s) => s.filter$),
                takeUntil(this._destroy$)
            )
            .subscribe((_filter) => {
                this.triggerInteractionEvent({ type: 'filter' });
            });
    }

    public triggerInteractionEvent(event: TableInteractionEvent) {
        this._interactionEventsSubject.next(event);
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: method signature, see #161
    public patchColumn(column: TableColumnItem<any> | string, partialUpdate: Partial<TableColumnItem<any>>) {
        this.tableViewSource?.patchColumn(column, partialUpdate);
        this._defaultTableColumnsSubject.next(
            patchTableColumn(this._defaultTableColumnsSubject.value, column, partialUpdate).updatedArray
        );
    }

    /**
     * Removes the placeholder of a `puibe-table-column` from the columns and patches its values into the column,
     * which was bound to `[field]` later. Like this, the values are applied as if they had been set after `[field]`.
     * Values `undefined` or `null` are not patched: before, they did not change the bound column either.
     */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: method signature, see #161
    public replacePlaceholderColumn(placeholder: TableColumnItem<any>, column: TableColumnItem<any>) {
        if (this.tableViewSource?.columnsArray?.includes(placeholder)) {
            this.tableViewSource.columns = this.tableViewSource.columnsArray.filter((c) => c !== placeholder);
        }
        if (this._defaultTableColumnsSubject.value.includes(placeholder)) {
            this._defaultTableColumnsSubject.next(
                this._defaultTableColumnsSubject.value.filter((c) => c !== placeholder)
            );
        }

        const values = withoutNullValues(placeholder);
        if (Object.keys(values).length > 0) {
            this.patchColumn(column, values);
        }
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: method signature, see #161
    public getColumn(column: TableColumnItem<any>) {
        if (!column) {
            return column ?? {};
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: the inferred return type of the public getColumn, see #161
        let existingColumn: TableColumnItem<any>;
        if (this.tableViewSource) {
            existingColumn = column.fieldName
                ? this.tableViewSource?.columns[column.fieldName as string]
                : this.tableViewSource.columnsArray.find((c) => c === column);
        } else {
            existingColumn =
                this._defaultTableColumnsSubject.value.find((c) => c === column) ??
                this._defaultTableColumnsSubject.value.find(
                    (c) => column.fieldName && c.fieldName === column.fieldName
                );
        }

        return existingColumn ?? column;
    }
}

function withoutNullValues(column: TableColumnItem<unknown>): Partial<TableColumnItem<unknown>> {
    return Object.fromEntries(Object.entries(column).filter(([_, value]) => value != null));
}

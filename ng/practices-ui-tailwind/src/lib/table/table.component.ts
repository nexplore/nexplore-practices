import { AsyncPipe, NgClass, NgComponentOutlet, NgTemplateOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    ElementRef,
    forwardRef,
    HostBinding,
    inject,
    input,
    linkedSignal,
    TemplateRef,
    Type,
    untracked,
} from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { DestroyService, StatusProgressOptions, StatusService } from '@nexplore/practices-ui';
import { TranslateModule } from '@ngx-translate/core';
import { BehaviorSubject, combineLatest, filter, map, startWith, Subject, switchMap, takeUntil } from 'rxjs';
import { PuiIconSpinnerComponent } from '../icons/icon-spinner.component';
import { setHostClassNames } from '../util/utils';
import { PuiTableColumnComponent } from './column/table-column.component';
import { ClassNames } from './constants';
import { PageService } from './pagination/page.service';
import { patchTableColumn, TableColumnItem, TableViewSource } from './table-view-source';

export interface ColumnTemplate {
    componentType?: Type<unknown>;
    template?: TemplateRef<unknown>;
    hideInRow?: boolean;
    hideInHeader?: boolean;
    noPadding?: boolean;
}

export type TableInteractionEvent =
    { type: 'sort' } | { type: 'page'; number: number } | { type: 'page-size'; number: number } | { type: 'filter' };

type ViewSourceWithOptions = [TableViewSource<any>, StatusProgressOptions | null | undefined];

@Component({
    standalone: true,
    selector: 'pui-table',
    templateUrl: './table.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [PageService, DestroyService],
    imports: [
        NgClass,
        AsyncPipe,
        TranslateModule,
        NgTemplateOutlet,
        NgComponentOutlet,
        PuiIconSpinnerComponent,
        forwardRef(() => PuiTableColumnComponent),
    ],
    host: {
        '[attr.role]': 'role()',
    },
})
export class PuiTableComponent {
    private _destroy$ = inject(DestroyService);
    private _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private _statusService = inject(StatusService);

    private readonly _defaultTableColumnsSubject = new BehaviorSubject<Array<TableColumnItem<any>>>([]);
    private readonly _interactionEventsSubject = new Subject<TableInteractionEvent>();

    @HostBinding('class')
    readonly className = 'table border-collapse border-spacing-0 transition-all duration-150';

    readonly headerCellClassName = ClassNames.TABLE_COLUMN;

    readonly role = input('table');

    readonly columnTranslationPrefix = input('');

    readonly beforeColumnTemplate = input<ColumnTemplate | null | undefined>(null);

    readonly tableViewSource = input<TableViewSource<any> | null | undefined>(null);

    /**
     * Options for the status service, specifiying how `tableViewSource` is registered.
     */
    readonly statusOptions = input<StatusProgressOptions | null | undefined>(null);

    readonly showBusyAnimation = input(true);

    readonly noItemsMessage = input<string | undefined>(undefined);

    /** The template rendered before the first column (bound via `beforeColumnTemplate` or set via `setBeforeColumnTemplate`). */
    readonly currentBeforeColumnTemplate = linkedSignal<ColumnTemplate | null>(
        () => this.beforeColumnTemplate() ?? null,
    );

    readonly beforeColumnTemplate$ = toObservable(this.currentBeforeColumnTemplate);

    private readonly _tableViewSource = computed(() => {
        const value = this.tableViewSource() ?? null;
        if (value) {
            untracked(() => {
                // Columns defined in the template before the view source was available are applied to the view source
                if (this._defaultTableColumnsSubject.value?.length) {
                    value.columns = this._defaultTableColumnsSubject.value;
                }
            });
        }
        return value;
    });

    /** The currently assigned table view source */
    get currentTableViewSource(): TableViewSource<any> | null {
        return this._tableViewSource();
    }

    readonly tableViewSource$ = toObservable(
        computed<ViewSourceWithOptions | null>(() => {
            const viewSource = this._tableViewSource();
            return viewSource ? [viewSource, this.statusOptions()] : null;
        }),
    ).pipe(
        filter((value): value is ViewSourceWithOptions => !!value),
        switchMap(([viewSource, options]) =>
            this._statusService.registerListViewSource$(viewSource, options ?? undefined),
        ), // TODO: List view source should auto register using fluent builder api
    );

    readonly columns$ = combineLatest([
        this.tableViewSource$.pipe(
            switchMap((s) => s.columnsArray$), // Make sure we have the latest version of the columns
            startWith(null), // We need to start with null, so that the default value below will be used as a fallback
        ),
        this._defaultTableColumnsSubject.asObservable(),
    ]).pipe(map(([cur, def]) => cur ?? def ?? []));

    readonly busy$ = this.tableViewSource$.pipe(switchMap((s) => s.busy$));

    readonly noItems$ = this.tableViewSource$.pipe(
        switchMap((s) => s.pageData$),
        map((pageData) => !pageData?.length),
        startWith(undefined),
    );

    readonly busyAndNoItems$ = combineLatest([this.busy$, this.noItems$]).pipe(
        map(([busy, noItems]) => busy && (noItems || noItems === undefined)),
    );

    readonly itemsCount$ = this.tableViewSource$.pipe(
        switchMap((s) => s.pageData$),
        map((pageData) => pageData?.length),
        startWith(undefined),
    );

    readonly eventNotificationTranslationKeys$ = this._interactionEventsSubject.pipe(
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
        }),
    );

    constructor() {
        this.busy$.pipe(takeUntil(this._destroy$)).subscribe((busy) => {
            setHostClassNames(
                {
                    'animate-pulse': busy && this.showBusyAnimation(),
                },
                this._elementRef,
            );
        });

        this.tableViewSource$
            .pipe(
                switchMap((s) => s.filter$),
                takeUntil(this._destroy$),
            )
            .subscribe((_filter) => {
                this.triggerInteractionEvent({ type: 'filter' });
            });
    }

    /** Sets the template rendered before the first column programmatically (e.g. by the selection directive) */
    setBeforeColumnTemplate(value: ColumnTemplate | null) {
        this.currentBeforeColumnTemplate.set(value);
    }

    triggerInteractionEvent(event: TableInteractionEvent) {
        this._interactionEventsSubject.next(event);
    }

    patchColumn(column: TableColumnItem<any> | string, partialUpdate: Partial<TableColumnItem<any>>) {
        this.currentTableViewSource?.patchColumn(column, partialUpdate);
        this._defaultTableColumnsSubject.next(
            patchTableColumn(this._defaultTableColumnsSubject.value, column, partialUpdate).updatedArray,
        );
    }

    getColumn(column: TableColumnItem<any>): TableColumnItem<any> | undefined {
        const tableViewSource = this.currentTableViewSource;
        let existingColumn: TableColumnItem<any> | undefined;
        if (tableViewSource) {
            existingColumn = column.fieldName
                ? tableViewSource.columns[column.fieldName as string]
                : tableViewSource.columnsArray.find((c) => c === column);
        } else {
            existingColumn =
                this._defaultTableColumnsSubject.value.find((c) => c === column) ??
                this._defaultTableColumnsSubject.value.find(
                    (c) => column.fieldName && c.fieldName === column.fieldName,
                );
            if (!existingColumn) {
                return undefined;
            }
        }

        return existingColumn ?? column;
    }
}

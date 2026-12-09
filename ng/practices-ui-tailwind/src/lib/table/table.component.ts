import { NgComponentOutlet, NgTemplateOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    effect,
    forwardRef,
    inject,
    input,
    linkedSignal,
    Signal,
    signal,
    TemplateRef,
    Type,
    untracked,
} from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { StatusProgressOptions, StatusService } from '@nexplore/practices-ui';
import { TranslateModule } from '@ngx-translate/core';
import { EMPTY, map, Observable, of, switchMap } from 'rxjs';
import { PuiIconSpinnerComponent } from '../icons/icon-spinner.component';
import { PuiTableColumnComponent } from './column/table-column.component';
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

const INTERACTION_NOTIFICATION_KEYS: Record<TableInteractionEvent['type'], string> = {
    sort: 'Practices.Labels_Table_Notification_Sort',
    page: 'Practices.Labels_Table_Notification_Page',
    'page-size': 'Practices.Labels_Table_Notification_PageSize',
    filter: 'Practices.Labels_Table_Notification_Filter',
};

@Component({
    selector: 'pui-table',
    templateUrl: './table.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [PageService],
    imports: [
        TranslateModule,
        NgTemplateOutlet,
        NgComponentOutlet,
        PuiIconSpinnerComponent,
        forwardRef(() => PuiTableColumnComponent),
    ],
    host: {
        class: 'table border-collapse border-spacing-0 transition-all duration-150',
        '[class.animate-pulse]': 'busy() && showBusyAnimation()',
        '[attr.role]': 'role()',
    },
})
export class PuiTableComponent {
    private readonly _statusService = inject(StatusService);

    /** Columns declared in the template while no view source is assigned (applied to the view source once it is set) */
    private readonly _defaultColumns = signal<Array<TableColumnItem<any>>>([]);
    private readonly _lastInteraction = signal<TableInteractionEvent | null>(null);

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

    /** The currently assigned table view source */
    readonly currentTableViewSource = computed(() => this.tableViewSource() ?? null);

    /** The currently assigned table view source as observable, used to switch over the streams of the (RxJS based) view source */
    readonly currentTableViewSource$ = toObservable(this.currentTableViewSource);

    private readonly _viewSourceColumns = this._fromViewSource((s) => s.columnsArray$, null);

    /** The columns of the view source, or the columns declared in the template if no view source is assigned */
    readonly columns = computed(() => this._viewSourceColumns() ?? this._defaultColumns());

    /** Whether the view source is busy, `undefined` as long as no view source is assigned */
    readonly busy: Signal<boolean | undefined> = this._fromViewSource((s) => s.busy$, undefined);

    /** Number of items on the current page, `undefined` as long as no page was loaded */
    readonly itemsCount: Signal<number | undefined> = this._fromViewSource(
        (s) => s.pageData$.pipe(map((pageData) => pageData?.length ?? 0)),
        undefined,
    );

    readonly noItems = computed(() => {
        const count = this.itemsCount();
        return count === undefined ? undefined : count === 0;
    });

    readonly busyAndNoItems = computed(() => !!this.busy() && this.noItems() !== false);

    /** Translation key and params of the last user interaction, announced to screen readers */
    readonly interactionNotification = computed(() => {
        const event = this._lastInteraction();
        return event ? { ...event, key: INTERACTION_NOTIFICATION_KEYS[event.type] } : null;
    });

    constructor() {
        // Columns declared in the template before the view source was available are applied to the view source
        effect(() => {
            const viewSource = this.currentTableViewSource();
            untracked(() => {
                const defaultColumns = this._defaultColumns();
                if (viewSource && defaultColumns.length) {
                    viewSource.columns = defaultColumns;
                }
            });
        });

        // Register the view source with the status service (busy indicator, error handling)
        effect((onCleanup) => {
            const viewSource = this.currentTableViewSource();
            const options = this.statusOptions() ?? undefined;
            if (viewSource) {
                const subscription = untracked(() =>
                    this._statusService.subscribeToListViewSource(viewSource, options),
                );
                onCleanup(() => subscription.unsubscribe());
            }
        });

        this.currentTableViewSource$
            .pipe(
                switchMap((s) => s?.filter$ ?? EMPTY),
                takeUntilDestroyed(),
            )
            .subscribe(() => this.triggerInteractionEvent({ type: 'filter' }));
    }

    /** Sets the template rendered before the first column programmatically (e.g. by the selection directive) */
    setBeforeColumnTemplate(value: ColumnTemplate | null) {
        this.currentBeforeColumnTemplate.set(value);
    }

    triggerInteractionEvent(event: TableInteractionEvent) {
        this._lastInteraction.set(event);
    }

    patchColumn(column: TableColumnItem<any> | string, partialUpdate: Partial<TableColumnItem<any>>) {
        this.currentTableViewSource()?.patchColumn(column, partialUpdate);
        this._defaultColumns.update((columns) => patchTableColumn(columns, column, partialUpdate).updatedArray);
    }

    getColumn(column: TableColumnItem<any>): TableColumnItem<any> | undefined {
        const tableViewSource = this.currentTableViewSource();
        if (tableViewSource) {
            const existingColumn = column.fieldName
                ? tableViewSource.columns[column.fieldName as string]
                : tableViewSource.columnsArray.find((c) => c === column);
            return existingColumn ?? column;
        }

        const defaultColumns = this._defaultColumns();
        return (
            defaultColumns.find((c) => c === column) ??
            defaultColumns.find((c) => column.fieldName && c.fieldName === column.fieldName)
        );
    }

    /** Creates a signal of a stream of the current view source, `initialValue` is used while no view source is assigned */
    private _fromViewSource<T, I>(project: (viewSource: TableViewSource<any>) => Observable<T>, initialValue: I) {
        return toSignal(this.currentTableViewSource$.pipe(switchMap((s) => (s ? project(s) : of(initialValue)))), {
            initialValue,
        });
    }
}

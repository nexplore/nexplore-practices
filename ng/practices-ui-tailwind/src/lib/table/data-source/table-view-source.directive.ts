import { computed, Directive, effect, inject, input, Signal, signal, untracked } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { StatusProgressOptions, StatusService } from '@nexplore/practices-ui';
import { EMPTY, map, Observable, of, switchMap } from 'rxjs';
import { patchTableColumn, TableColumnItem, TableViewSource } from '../table-view-source';

export type TableInteractionEvent =
    { type: 'sort' } | { type: 'page'; number: number } | { type: 'page-size'; number: number } | { type: 'filter' };

const INTERACTION_NOTIFICATION_KEYS: Record<TableInteractionEvent['type'], string> = {
    sort: 'Practices.Labels_Table_Notification_Sort',
    page: 'Practices.Labels_Table_Notification_Page',
    'page-size': 'Practices.Labels_Table_Notification_PageSize',
    filter: 'Practices.Labels_Table_Notification_Filter',
};

/**
 * Connects a `TableViewSource` to a composable table (and optional sibling pagination / status elements).
 *
 * Attach it directly to `<table puiTable [puiTableViewSource]="source">` or to a wrapper element
 * enclosing both the table and its footer / pagination bar.
 */
@Directive({
    selector: '[puiTableViewSource]',
    exportAs: 'puiTableViewSource',
})
export class PuiTableViewSourceDirective<T = any> {
    private readonly _statusService = inject(StatusService);

    private readonly _defaultColumns = signal<Array<TableColumnItem<T>>>([]);
    private readonly _lastInteraction = signal<TableInteractionEvent | null>(null);

    readonly tableViewSource = input<TableViewSource<T> | null | undefined>(null, { alias: 'puiTableViewSource' });

    readonly columnTranslationPrefix = input('');

    /**
     * Options for the status service, specifying how `tableViewSource` is registered.
     */
    readonly statusOptions = input<StatusProgressOptions | null | undefined>(null);

    /** The currently assigned table view source */
    readonly currentTableViewSource = computed(() => this.tableViewSource() ?? null);

    /** Observable stream of the assigned view source, used to switch over its RxJS streams. */
    readonly currentTableViewSource$ = toObservable(this.currentTableViewSource);

    private readonly _viewSourceColumns = this._fromViewSource((s) => s.columnsArray$, null);

    /** The columns of the view source, or template-registered columns when no view source is assigned */
    readonly columns = computed(() => this._viewSourceColumns() ?? this._defaultColumns());

    /** Items of the current page */
    readonly items: Signal<T[]> = this._fromViewSource((s) => s.pageData$.pipe(map((data) => data ?? [])), [] as T[]);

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
        effect(() => {
            const viewSource = this.currentTableViewSource();
            untracked(() => {
                const defaultColumns = this._defaultColumns();
                if (viewSource && defaultColumns.length) {
                    viewSource.columns = defaultColumns;
                }
            });
        });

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

    triggerInteractionEvent(event: TableInteractionEvent) {
        this._lastInteraction.set(event);
    }

    patchColumn(column: TableColumnItem<T> | string, partialUpdate: Partial<TableColumnItem<T>>) {
        this.currentTableViewSource()?.patchColumn(column, partialUpdate);
        this._defaultColumns.update((columns) => patchTableColumn(columns, column, partialUpdate).updatedArray);
    }

    getColumn(column: TableColumnItem<T>): TableColumnItem<T> | undefined {
        const tableViewSource = this.currentTableViewSource();
        if (tableViewSource) {
            const existingColumn = column.fieldName
                ? tableViewSource.columns[column.fieldName as keyof T]
                : tableViewSource.columnsArray.find((c) => c === column);
            return existingColumn ?? column;
        }

        const defaultColumns = this._defaultColumns();
        return (
            defaultColumns.find((c) => c === column) ??
            defaultColumns.find((c) => column.fieldName && c.fieldName === column.fieldName)
        );
    }

    private _fromViewSource<R, I>(project: (viewSource: TableViewSource<T>) => Observable<R>, initialValue: I) {
        return toSignal(this.currentTableViewSource$.pipe(switchMap((s) => (s ? project(s) : of(initialValue)))), {
            initialValue,
        });
    }
}

import type { AbstractCommand } from '@nexplore/practices-ng-commands';
import type { ValueOrGetter, ValueOrSignal } from '@nexplore/practices-ng-common-util';
import { unwrapSignalLike } from '@nexplore/practices-ng-common-util';
import type { TypedFormGroup } from '@nexplore/practices-ng-forms';
import type { IListResult, IQueryParamsWithFilter } from '../types';
import type { HasTypedQueryParams } from '../types-internal';
import { commandToListResultObservable } from '../utils/command-list-util';
import {
    createViewSourceResultLoader,
    reloadOnCommandChange,
    reloadOnNewResults,
} from '../utils/view-source-result-loader';
import { arrayToInMemorySortedListResult, arrayToListResult } from '../utils/list-result-util';
import { getDefaultQueryParams } from '../utils/internal-util';
import type { PersistParamsConfig } from './create-table-view-source-with-persisted-params';
import type { Extensions } from './extensions';
import { createExtendableTableViewSource } from './extensions';
import type { TableViewSourceWithSignals, TypedTableViewSourceConfigWithoutLoadFn } from './types';

type AdditionalConfig = {
    /**
     * If `true`, the data will be sorted in memory.
     *
     * Default is `true`.
     */
    sortInMemory?: boolean;

    /**
     * If `true`, the query command will be triggered with the filter of the table view source.
     *
     * Default is `false`.
     */
    triggerQueryCommandWithFilter?: boolean;
};

export function createTableViewSourceFromCommand<TData, TArgs, TFilter = TArgs, TOrdering = TData>(
    command: ValueOrGetter<AbstractCommand<TArgs, TData[] | null | undefined>>,
    config: AdditionalConfig & TypedTableViewSourceConfigWithoutLoadFn<TData, IListResult<TData>, TFilter, TOrdering>
): TableViewSourceWithSignals<TData, TFilter> & Extensions;

export function createTableViewSourceFromCommand<TData, TArgs>(
    command: ValueOrGetter<AbstractCommand<TArgs, TData[] | null | undefined>>
): TypedTableViewSourceFactoryFluentApi<TData, TArgs>;

/**
 * Creates a new `TableViewSource` from a query command.
 *
 * Expects the query command to return an array of items.
 *
 * Notice: By default does NOT trigger the query command automatically (unless the command was created with `withAutoTrigger`).
 *
 * This can be overridden by setting `config.triggerQueryCommandWithFilter` to `true`. The table view source then triggers the query command
 * with its filter whenever it loads, unless the command already has a result for that filter (e.g. from `withAutoTrigger`, or after only the
 * ordering or page changed). While the command runs with other arguments, it waits for that run first, unless the command uses
 * `cancelRunning` and either the filter is set, or the running run is one that a list view source started with a set filter.
 * So a command that never completes (e.g. a store) keeps the table view source busy when it
 * needs another filter. `refresh()` always triggers it. Table view sources that share a command ignore the results that
 * another one loaded for a different filter.
 *
 * @param command The query command to use.
 * @param config The configuration for the TableViewSource.
 * - `columns`: The columns to display in the table.
 * - `columnTranslationPrefix`: Optional prefix for the column translations.
 * - `transformFieldForOrdering`: Optional function to transform the field name for ordering.
 * - `sortInMemory`: Optional flag to sort the data in memory. Default is `true`.
 * - `triggerQueryCommandWithFilter`: Optional flag to trigger the query command with the filter. Default is `false`. f `false` the `QueryCommand` will never be triggered by the `TableViewSource`.
 */
export function createTableViewSourceFromCommand<TData, TArgs, TFilter = TArgs, TOrdering = TData>(
    command: ValueOrGetter<AbstractCommand<TArgs, TData[] | null | undefined>>,
    config?: AdditionalConfig & TypedTableViewSourceConfigWithoutLoadFn<TData, IListResult<TData>, TFilter, TOrdering>
): (TableViewSourceWithSignals<TData, TFilter> & Extensions) | TypedTableViewSourceFactoryFluentApi<TData, TArgs> {
    if (!config) {
        return createTableViewSourceFactoryFluentApi<TData, TArgs>(command);
    }

    const triggerQueryCommandWithFilter = config.triggerQueryCommandWithFilter ?? false;
    const sortInMemory = config.sortInMemory ?? true;
    const currentCommand = () => unwrapSignalLike(command);
    const loader = createViewSourceResultLoader(currentCommand);

    const tableViewSource = createExtendableTableViewSource<TData, TFilter>(
        config,
        (params: IQueryParamsWithFilter<TFilter>) => {
            const cmd = currentCommand();
            if (!triggerQueryCommandWithFilter) {
                loader.setLoadedFilter(params.filter);
                return cmd ? commandToListResultObservable(cmd, params, { sortInMemory }) : { data: [], total: 0 };
            }
            return loader
                .load(params.filter)
                .pipe(
                    sortInMemory
                        ? arrayToInMemorySortedListResult<TData, TFilter>(params, { disableFiltering: true })
                        : arrayToListResult()
                );
        },
        getDefaultQueryParams(config as unknown as HasTypedQueryParams<TFilter, TOrdering>)
    );

    const reload = tableViewSource.refresh.bind(tableViewSource);
    // Without triggering the command, the table view source shows any result of the command.
    reloadOnNewResults(
        currentCommand,
        reload,
        triggerQueryCommandWithFilter ? loader.isResultOfOtherListViewSource : undefined
    );
    reloadOnCommandChange(currentCommand, reload);

    tableViewSource.refresh = () => {
        if (triggerQueryCommandWithFilter) {
            loader.requestFreshResult();
        }
        reload();
    };

    return tableViewSource;
}

function createTableViewSourceFactoryFluentApi<TData, TArgs>(
    command: ValueOrGetter<AbstractCommand<TArgs, TData[] | null | undefined>>
) {
    return {
        withConfig<TFilter = TArgs, TOrdering = TData>(
            config: AdditionalConfig &
                TypedTableViewSourceConfigWithoutLoadFn<TData, IListResult<TData>, TFilter, TOrdering>
        ) {
            return createTableViewSourceFromCommand(command, config);
        },
        withFilterForm<TFilter = TArgs, TOrdering = TData>(
            config: AdditionalConfig &
                TypedTableViewSourceConfigWithoutLoadFn<TData, IListResult<TData>, TFilter, TOrdering> &
                (
                    | {
                          filterForm: ValueOrSignal<TypedFormGroup<TFilter>>;
                      }
                    | ValueOrSignal<TypedFormGroup<TFilter>>
                )
        ) {
            return createTableViewSourceFromCommand(command, config).withFilterForm(
                config as Parameters<Extensions['withFilterForm']>[0]
            );
        },
        withPersistedParams<TFilter = TArgs, TOrdering = TData>(
            config: AdditionalConfig &
                TypedTableViewSourceConfigWithoutLoadFn<TData, IListResult<TData>, TFilter, TOrdering> &
                PersistParamsConfig<TFilter, TData>
        ) {
            return createTableViewSourceFromCommand(command, config).withPersistedParams(config);
        },
    };
}

type TypedTableViewSourceFactoryFluentApi<TData, TArgs> = ReturnType<
    typeof createTableViewSourceFactoryFluentApi<TData, TArgs>
>;

import type { AbstractCommand } from '@nexplore/practices-ng-commands';
import type { ValueOrGetter } from '@nexplore/practices-ng-common-util';
import { unwrapSignalLike } from '@nexplore/practices-ng-common-util';
import type { Observable } from 'rxjs';
import { of } from 'rxjs';
import type { IQueryParamsWithFilter } from '../types';
import { commandToListResultObservable } from '../utils/command-list-util';
import {
    createViewSourceResultLoader,
    reloadOnCommandChange,
    reloadOnNewResults,
} from '../utils/view-source-result-loader';
import { arrayToInMemorySortedListResult, arrayToListResult } from '../utils/list-result-util';
import { createSelectViewSourceInternal } from './extensions';
import type {
    SelectViewSourceFilterType,
    SelectViewSourceLabelKey,
    SelectViewSourceWithSignals,
    TypedSelectViewSourceConfig,
} from './types';

type QueryCommand<TArgs, TData> = AbstractCommand<TArgs, TData[] | null | undefined>;

type AdditionalConfig = {
    /**
     * If `true`, the data will be sorted in memory.
     *
     * Defaults to `false`.
     */
    sortInMemory?: boolean;

    /**
     * If `true`, the query command will be triggered with the filter of the select view source.
     *
     * Defaults to `true`.
     */
    triggerQueryCommandWithFilter?: boolean;
};

/**
 * Creates a new `SelectViewSource` from a query command.
 *
 * Expects the query command to return an array of items.
 *
 * By default, the select view source triggers the query command with its filter whenever it loads,
 * unless the command already has a result for that filter (e.g. from `withAutoTrigger`). `refresh()` always triggers it.
 * A failed run is not triggered again until the filter changes or `refresh()` is called.
 * A command that never completes (e.g. a store) keeps the select view source busy when a filter is applied, unless it uses `cancelRunning`.
 *
 * When `command` is a signal or getter that returns another command, the select view source loads again with the same rules.
 * If it returns no command, the list is empty.
 *
 * Select view sources that share a command also share its `result`. A select view source ignores a result that another one
 * loaded for a different filter, and keeps showing its own one. Still, give each select view source its own command where possible.
 *
 * @param command The query command to use.
 * @param config The configuration for the SelectViewSource.
 * - `sortInMemory`: Optional flag to sort the data in memory. Default is `false`.
 * - `triggerQueryCommandWithFilter`: Optional flag to trigger the query command with the filter. Default is `true`. If `false` the `QueryCommand` will never be triggered by the `SelectViewSource`.
 */
export function createSelectViewSourceFromCommand<
    TData,
    TArgs,
    TLabelKey extends SelectViewSourceLabelKey<TData> = SelectViewSourceLabelKey<TData>,
    TQueryParams = TData,
    TFilter extends SelectViewSourceFilterType<TData, TLabelKey> = SelectViewSourceFilterType<TData, TLabelKey>,
>(
    command: ValueOrGetter<QueryCommand<TArgs, TData>>,
    config?: AdditionalConfig & Omit<TypedSelectViewSourceConfig<TData, TLabelKey, TQueryParams>, 'loadFn'>
): SelectViewSourceWithSignals<TData, TFilter> {
    const options = { sortInMemory: false, triggerQueryCommandWithFilter: true, ...config };
    const currentCommand = () => unwrapSignalLike<QueryCommand<TArgs, TData> | undefined>(command);
    const loader = createViewSourceResultLoader(currentCommand);

    const toListResult = (result$: Observable<TData[] | null | undefined>, params: IQueryParamsWithFilter<TFilter>) =>
        result$.pipe(
            options.sortInMemory
                ? arrayToInMemorySortedListResult<TData, TFilter>(params, { disableFiltering: true })
                : arrayToListResult()
        );

    const selectViewSource = createSelectViewSourceInternal<TData, TLabelKey, TQueryParams, TFilter>(
        // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- TS cannot relate the generic config type (without loadFn, with AdditionalConfig) to the select view source config
        {
            ...config,
            loadFn: (params: IQueryParamsWithFilter<TFilter>) => {
                if (!options.triggerQueryCommandWithFilter) {
                    loader.setLoadedFilter(params.filter);
                    const cmd = currentCommand();
                    return cmd
                        ? commandToListResultObservable(cmd, params, { sortInMemory: options.sortInMemory })
                        : toListResult(of([]), params);
                }
                return toListResult(loader.load(params.filter), params);
            },
        } as TypedSelectViewSourceConfig<TData, TLabelKey, TQueryParams>
    );

    const reload = selectViewSource.refresh.bind(selectViewSource);
    // Without triggering the command, the select view source shows any result of the command.
    reloadOnNewResults(
        currentCommand,
        reload,
        options.triggerQueryCommandWithFilter ? loader.isResultOfOtherListViewSource : undefined
    );
    reloadOnCommandChange(currentCommand, reload);

    selectViewSource.refresh = () => {
        if (options.triggerQueryCommandWithFilter) {
            loader.requestFreshResult();
        }
        reload();
    };

    return selectViewSource;
}

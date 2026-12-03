import { untracked } from '@angular/core';
import type { AbstractCommand } from '@nexplore/practices-ng-commands';
import type { ValueOrGetter } from '@nexplore/practices-ng-common-util';
import { unwrapSignalLike } from '@nexplore/practices-ng-common-util';
import { subscriptionEffect } from '@nexplore/practices-ng-signals';
import type { Observable } from 'rxjs';
import { delay, from, of, switchMap, take } from 'rxjs';
import type { IListResult } from '../types';
import { commandToListResultObservable } from '../utils/command-list-util';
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
    const currentCommand = () => unwrapSignalLike(command);

    let runningOwnTrigger: { filter: unknown } | undefined;
    let fetchOnNextLoad = false;

    const toListResult = (result$: Observable<TData[] | null | undefined>, params: any) =>
        result$.pipe(
            options.sortInMemory
                ? arrayToInMemorySortedListResult<TData, TFilter>(params, { disableFiltering: true })
                : arrayToListResult()
        );

    const showLatestResult = (cmd: QueryCommand<TArgs, TData>, params: any) => toListResult(of(cmd.result), params);

    const triggerWithFilter = (cmd: QueryCommand<TArgs, TData>, params: any) => {
        const ownTrigger = (runningOwnTrigger = { filter: params.filter });
        const forgetOwnTrigger = () => {
            if (runningOwnTrigger === ownTrigger) {
                runningOwnTrigger = undefined;
            }
        };
        const result = cmd.triggerAsync(params.filter, { whenNotTriggeredBehavior: 'return-last-result' });
        result.then(forgetOwnTrigger, forgetOwnTrigger);
        return toListResult(from(result), params);
    };

    const isOwnTriggerRunningWith = (filter: unknown) => runningOwnTrigger?.filter === filter;

    const mustWaitFor = (cmd: QueryCommand<TArgs, TData>, filter: unknown) =>
        cmd.busy && (isOwnTriggerRunningWith(filter) || !cancelsRunning(cmd) || isEmptyFilter(filter));

    const letQueuedTriggersStartFirst = delay<void>(0);

    const loadAfterCompletionOf = (cmd: QueryCommand<TArgs, TData>, params: any): Observable<IListResult<TData>> =>
        cmd.completed$.pipe(
            take(1),
            letQueuedTriggersStartFirst,
            switchMap(() => load(params, true))
        );

    const load = (params: any, mayShowLatestResult: boolean): Observable<IListResult<TData>> => {
        const cmd = currentCommand();
        if (mayShowLatestResult && holdsResultFor(cmd, params.filter)) {
            return showLatestResult(cmd, params);
        }
        if (mustWaitFor(cmd, params.filter)) {
            return loadAfterCompletionOf(cmd, params);
        }
        return triggerWithFilter(cmd, params);
    };

    const selectViewSource = createSelectViewSourceInternal<TData, TLabelKey, TQueryParams, TFilter>({
        ...config,
        loadFn: (params: any) => {
            if (!options.triggerQueryCommandWithFilter) {
                return commandToListResultObservable(currentCommand(), params, options);
            }
            const mayShowLatestResult = !fetchOnNextLoad;
            fetchOnNextLoad = false;
            return load(params, mayShowLatestResult);
        },
    } as TypedSelectViewSourceConfig<TData, TLabelKey, TQueryParams>);

    const reload = selectViewSource.refresh.bind(selectViewSource);
    reloadOnNewResults(currentCommand, reload);

    selectViewSource.refresh = () => {
        fetchOnNextLoad = options.triggerQueryCommandWithFilter;
        reload();
    };

    return selectViewSource;
}

function reloadOnNewResults<TArgs, TResult>(
    currentCommand: () => AbstractCommand<TArgs, TResult> | undefined,
    reload: () => void
) {
    subscriptionEffect(() => {
        const cmd = currentCommand();
        return cmd ? untracked(() => cmd.result$.subscribe(() => reload())) : undefined;
    });
}

function holdsResultFor<TArgs, TResult>(command: AbstractCommand<TArgs, TResult>, filter: unknown): boolean {
    return hasProducedResult(command) && isSameFilter(command.lastInvokedWithArgs, filter);
}

function hasProducedResult<TArgs, TResult>(command: AbstractCommand<TArgs, TResult>): boolean {
    return command.result !== undefined || command.lastInvokedWithArgs !== undefined;
}

function cancelsRunning<TArgs, TResult>(command: AbstractCommand<TArgs, TResult>): boolean {
    return command.options?.concurrentTriggerBehavior?.type === 'cancelRunning';
}

function isEmptyFilter(filter: unknown): boolean {
    return setFilterValues(filter).length === 0;
}

/** Compares two filters shallowly, treating empty values (`undefined`, `null`, `''`) as not set. */
function isSameFilter(a: unknown, b: unknown): boolean {
    const x = setFilterValues(a);
    const y = setFilterValues(b);
    return x.length === y.length && x.every(([key, value]) => y.some(([k, v]) => k === key && v === value));
}

function setFilterValues(filter: unknown): [string, unknown][] {
    return filter && typeof filter === 'object'
        ? Object.entries(filter).filter(([, v]) => v !== undefined && v !== null && v !== '')
        : [];
}

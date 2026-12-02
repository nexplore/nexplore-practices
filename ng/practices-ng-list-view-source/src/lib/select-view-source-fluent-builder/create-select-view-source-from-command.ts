import { untracked } from '@angular/core';
import { AbstractCommand } from '@nexplore/practices-ng-commands';
import { unwrapSignalLike, ValueOrGetter } from '@nexplore/practices-ng-common-util';
import { subscriptionEffect } from '@nexplore/practices-ng-signals';
import { delay, from, Observable, of, switchMap, take } from 'rxjs';
import { IListResult } from '../types';
import { commandToListResultObservable } from '../utils/command-list-util';
import { arrayToInMemorySortedListResult, arrayToListResult } from '../utils/list-result-util';
import { createSelectViewSourceInternal } from './extensions';
import {
    SelectViewSourceFilterType,
    SelectViewSourceLabelKey,
    SelectViewSourceWithSignals,
    TypedSelectViewSourceConfig,
} from './types';

const NO_RUN = Symbol('noRun');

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
 * unless the command already has a result for that filter (e.g. from `withAutoTrigger`).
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
    TFilter extends SelectViewSourceFilterType<TData, TLabelKey> = SelectViewSourceFilterType<TData, TLabelKey>
>(
    command: ValueOrGetter<AbstractCommand<TArgs, TData[] | null | undefined>>,
    config?: AdditionalConfig & Omit<TypedSelectViewSourceConfig<TData, TLabelKey, TQueryParams>, 'loadFn'>
): SelectViewSourceWithSignals<TData, TFilter> {
    const options = { sortInMemory: false, triggerQueryCommandWithFilter: true, ...config };

    /** The filter of the run this select view source started and that has not settled yet. */
    let ownRunFilter: unknown = NO_RUN;
    /** Set by a `refresh()` of the caller: the next load requests the data even if the command holds a result for the filter. */
    let refreshRequested = false;

    const load = (params: any, useExistingResult: boolean): Observable<IListResult<TData>> => {
        const cmd = unwrapSignalLike(command);
        // The command already holds the result for this filter: show it instead of requesting it again.
        // A run with arguments counts even if its result is `undefined`, so such a result does not re-trigger endlessly.
        const hasResult = cmd.result !== undefined || cmd.resultArgs !== undefined;
        if (useExistingResult && hasResult && isSameFilter(cmd.resultArgs, params.filter)) {
            return toListResult(of(cmd.result), params);
        }
        // A running command would ignore or queue the trigger: wait for it, then decide again in a new macrotask,
        // so that triggers queued by `waitForRunning` start first. A command that cancels running triggers takes a new filter right away.
        if (
            cmd.busy &&
            (ownRunFilter === params.filter || !cancelsRunning(cmd) || isSameFilter(params.filter, undefined))
        ) {
            return cmd.completed$.pipe(
                take(1),
                delay(0),
                switchMap(() => load(params, true))
            );
        }
        const run = (ownRunFilter = params.filter);
        const settle = () => ownRunFilter === run && (ownRunFilter = NO_RUN);
        const result = cmd.triggerAsync(params.filter, { whenNotTriggeredBehavior: 'return-last-result' });
        result.then(settle, settle);
        return toListResult(from(result), params);
    };

    const selectViewSource = createSelectViewSourceInternal<TData, TLabelKey, TQueryParams, TFilter>({
        ...config,
        loadFn: (params: any) => {
            if (!options.triggerQueryCommandWithFilter) {
                return commandToListResultObservable(unwrapSignalLike(command), params, options);
            }
            const useExistingResult = !refreshRequested;
            refreshRequested = false;
            return load(params, useExistingResult);
        },
    } as TypedSelectViewSourceConfig<TData, TLabelKey, TQueryParams>);

    const toListResult = (result$: Observable<TData[] | null | undefined>, params: any) =>
        result$.pipe(
            options.sortInMemory
                ? arrayToInMemorySortedListResult<TData, TFilter>(params, { disableFiltering: true })
                : arrayToListResult()
        );

    // Reloads on new results of the command (the load shows them if they belong to the filter).
    const reload = selectViewSource.refresh.bind(selectViewSource);
    subscriptionEffect(() => {
        const cmd = unwrapSignalLike(command);
        return cmd ? untracked(() => cmd.result$.subscribe(() => reload())) : undefined;
    });

    // A refresh of the caller (e.g. after a save) requests the data again.
    selectViewSource.refresh = () => {
        refreshRequested = options.triggerQueryCommandWithFilter;
        reload();
    };

    return selectViewSource;
}

function cancelsRunning<TArgs, TResult>(command: AbstractCommand<TArgs, TResult>): boolean {
    return command.options?.concurrentTriggerBehavior?.type === 'cancelRunning';
}

/** Compares two filters shallowly, treating empty values (`undefined`, `null`, `''`) as not set. */
function isSameFilter(a: unknown, b: unknown): boolean {
    const x = setValues(a);
    const y = setValues(b);
    return x.length === y.length && x.every(([key, value]) => y.some(([k, v]) => k === key && v === value));
}

function setValues(filter: unknown): [string, unknown][] {
    return filter && typeof filter === 'object'
        ? Object.entries(filter).filter(([, v]) => v !== undefined && v !== null && v !== '')
        : [];
}

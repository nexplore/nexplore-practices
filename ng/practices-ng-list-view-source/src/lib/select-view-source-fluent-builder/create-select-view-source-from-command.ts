import { effect, untracked } from '@angular/core';
import { AbstractCommand } from '@nexplore/practices-ng-commands';
import { unwrapSignalLike, ValueOrGetter } from '@nexplore/practices-ng-common-util';
import { subscriptionEffect } from '@nexplore/practices-ng-signals';
import { delay, filter, from, Observable, of, switchMap, take, tap } from 'rxjs';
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
    TFilter extends SelectViewSourceFilterType<TData, TLabelKey> = SelectViewSourceFilterType<TData, TLabelKey>
>(
    command: ValueOrGetter<QueryCommand<TArgs, TData>>,
    config?: AdditionalConfig & Omit<TypedSelectViewSourceConfig<TData, TLabelKey, TQueryParams>, 'loadFn'>
): SelectViewSourceWithSignals<TData, TFilter> {
    const options = { sortInMemory: false, triggerQueryCommandWithFilter: true, ...config };
    const currentCommand = () => unwrapSignalLike(command) as QueryCommand<TArgs, TData> | undefined;
    const owner = {};

    let runningOwnTrigger: { filter: unknown } | undefined;
    let fetchOnNextLoad = false;
    let loadedFilter: unknown;
    /** The result of the command this select view source showed last, kept for when another select view source replaces it. */
    let shownResult: { cmd: QueryCommand<TArgs, TData>; filter: unknown; result: TData[] | null | undefined } | undefined;

    const remember = (cmd: QueryCommand<TArgs, TData>, filter: unknown, result: TData[] | null | undefined) => {
        shownResult = { cmd, filter, result };
    };

    const toListResult = (result$: Observable<TData[] | null | undefined>, params: any) =>
        result$.pipe(
            options.sortInMemory
                ? arrayToInMemorySortedListResult<TData, TFilter>(params, { disableFiltering: true })
                : arrayToListResult()
        );

    /** Drops what a previous command delivers after the command changed, until the reload replaces the load. */
    const whileCurrent = <T>(cmd: QueryCommand<TArgs, TData>) => filter<T>(() => currentCommand() === cmd);

    const showLatestResult = (cmd: QueryCommand<TArgs, TData>, params: any) => {
        remember(cmd, params.filter, cmd.result);
        return toListResult(of(cmd.result), params);
    };

    /** Another select view source replaced the result of the command, while this one still shows its own result for the filter. */
    const holdsOwnResultFor = (cmd: QueryCommand<TArgs, TData>, filter: unknown) =>
        shownResult?.cmd === cmd && isSameFilter(shownResult.filter, filter) && isResultOfOtherSelectViewSource(cmd);

    const showOwnResult = (params: any) => toListResult(of(shownResult?.result), params);

    const showNoCommand = (params: any) => toListResult(of([]), params);

    const triggerWithFilter = (cmd: QueryCommand<TArgs, TData>, params: any) => {
        selectViewSourceRuns.set(cmd, { owner, filter: params.filter });
        const ownTrigger = (runningOwnTrigger = { filter: params.filter });
        const forgetOwnTrigger = () => {
            if (runningOwnTrigger === ownTrigger) {
                runningOwnTrigger = undefined;
            }
        };
        const result = cmd.triggerAsync(params.filter, { whenNotTriggeredBehavior: 'return-last-result' });
        result.then(forgetOwnTrigger, forgetOwnTrigger);
        return toListResult(
            from(result).pipe(
                whileCurrent(cmd),
                tap((r) => remember(cmd, params.filter, r))
            ),
            params
        );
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
        if (!cmd) {
            return showNoCommand(params);
        }
        if (mayShowLatestResult && holdsResultFor(cmd, params.filter)) {
            return showLatestResult(cmd, params);
        }
        if (mayShowLatestResult && holdsOwnResultFor(cmd, params.filter)) {
            return showOwnResult(params);
        }
        if (mustWaitFor(cmd, params.filter)) {
            return loadAfterCompletionOf(cmd, params);
        }
        return triggerWithFilter(cmd, params);
    };

    const selectViewSource = createSelectViewSourceInternal<TData, TLabelKey, TQueryParams, TFilter>({
        ...config,
        loadFn: (params: any) => {
            loadedFilter = params.filter;
            if (!options.triggerQueryCommandWithFilter) {
                const cmd = currentCommand();
                return cmd ? commandToListResultObservable(cmd, params, options) : showNoCommand(params);
            }
            const mayShowLatestResult = !fetchOnNextLoad;
            fetchOnNextLoad = false;
            return load(params, mayShowLatestResult);
        },
    } as TypedSelectViewSourceConfig<TData, TLabelKey, TQueryParams>);

    /** The result belongs to another select view source of the command, which loaded it for another filter. */
    const isResultOfOtherSelectViewSource = (cmd: QueryCommand<TArgs, TData>) => {
        const run = selectViewSourceRuns.get(cmd);
        return (
            run !== undefined &&
            run.owner !== owner &&
            run.filter === cmd.lastInvokedWithArgs &&
            !isSameFilter(run.filter, loadedFilter)
        );
    };

    const reload = selectViewSource.refresh.bind(selectViewSource);
    reloadOnNewResults(currentCommand, reload, isResultOfOtherSelectViewSource);
    reloadOnCommandChange(currentCommand, reload);

    selectViewSource.refresh = () => {
        fetchOnNextLoad = options.triggerQueryCommandWithFilter;
        reload();
    };

    return selectViewSource;
}

/**
 * The latest run that a select view source started, per command.
 * Lets the other select view sources of the same command recognize its result, so they don't trigger each other endlessly.
 */
const selectViewSourceRuns = new WeakMap<AbstractCommand<any, any>, { owner: object; filter: unknown }>();

function reloadOnNewResults<TCommand extends AbstractCommand<any, any>>(
    currentCommand: () => TCommand | undefined,
    reload: () => void,
    isResultOfOtherSelectViewSource: (cmd: TCommand) => boolean
) {
    subscriptionEffect(() => {
        const cmd = currentCommand();
        return cmd
            ? untracked(() =>
                  cmd.result$.subscribe(() => {
                      if (!isResultOfOtherSelectViewSource(cmd)) {
                          reload();
                      }
                  })
              )
            : undefined;
    });
}

function reloadOnCommandChange<TCommand>(currentCommand: () => TCommand | undefined, reload: () => void) {
    let previous: { command: TCommand | undefined } | undefined;
    effect(() => {
        const cmd = currentCommand();
        if (previous && previous.command !== cmd) {
            untracked(reload);
        }
        previous = { command: cmd };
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

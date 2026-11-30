import { computed, isDevMode, untracked } from '@angular/core';
import { AbstractCommand } from '@nexplore/practices-ng-commands';
import { unwrapSignalLike, ValueOrGetter } from '@nexplore/practices-ng-common-util';
import { subscriptionEffect } from '@nexplore/practices-ng-signals';
import { asyncScheduler, concat, defer, from, merge, Observable, of, Subject } from 'rxjs';
import { filter, finalize, observeOn, switchMap, take, tap } from 'rxjs/operators';
import { IListResult, IQueryParamsWithFilter } from '../types';
import { commandToListResultObservable } from '../utils/command-list-util';
import { arrayToInMemorySortedListResult, arrayToListResult } from '../utils/list-result-util';
import { createSelectViewSourceInternal } from './extensions';
import {
    SelectViewSourceFilterType,
    SelectViewSourceLabelKey,
    SelectViewSourceWithSignals,
    TypedSelectViewSourceConfig,
} from './types';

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
 * By default, the select view source triggers the query command itself with its filter whenever it loads.
 * A command created with `command.query.withManualTrigger` is therefore sufficient.
 * If the command is still running, the select view source waits for it to complete before triggering it. A command that cancels running triggers is triggered
 * right away instead, for an own run and when a filter is applied (an external run may never complete).
 *
 * When the command produces a result elsewhere (e.g. triggered by `withAutoTrigger`, or set via `withMutableResult`), the select view source shows that result
 * without triggering the command again, as long as no filter is applied (the initial filter, ignoring empty values). Otherwise, it triggers the command again with its filter.
 * An existing result that another select view source loaded with a different filter (e.g. in a dialog that was closed after a search) is not shown; the command
 * is triggered with the filter of the select view source instead.
 *
 * When `command` is a signal or getter and returns another command, the select view source loads again: it shows the result of the new command,
 * or triggers it with its filter, following the same rules. The switch is only detected if the getter reads a signal (e.g. a signal input);
 * a getter over a plain property (e.g. a decorator `@Input`) uses the new command on the next load, but keeps listening to the results of the first one.
 *
 * A select view source ignores the results of runs that another select view source triggered with a different filter, e.g. one in a dialog
 * that was closed during a search. Still, each select view source should have its own command: select view sources sharing one command
 * also share its `result`, so each run replaces the result of the others.
 * In dev mode, a warning is logged when a command is used by more than one select view source at the same time.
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

    // Only a change to another command matters for the subscription. A getter may read signals that change while it still returns the same command.
    const currentCommand = computed(() => unwrapSignalLike(command));

    const noKnownResult = Symbol('noKnownResult');

    let isTriggeringCommand = false;
    let isCommandRunOwn = false;
    let hasCommandRunResult = false;
    let lastKnownResult: TData[] | null | undefined | typeof noKnownResult;
    let hasExternalResult = false;
    let waitingLoadCount = 0;
    let ownTriggerCount = 0;
    let hasLoadedWithoutCommand = false;
    let hasHadCommand = false;
    let subscribedCommand: AbstractCommand<TArgs, TData[] | null | undefined> | undefined;
    /** The run of the command in progress, if another select view source triggered it. */
    let externalSelectViewSourceRun: SelectViewSourceRun | undefined;
    const externalResultWhileWaiting$ = new Subject<void>();

    /** The result of such a run belongs to the filter of the other select view source, unless it is the initial filter of this one. */
    const isExternalRunOfOtherFilter = () =>
        externalSelectViewSourceRun !== undefined && !isSameFilter(externalSelectViewSourceRun.filter, initialFilter);

    const toListResult = (
        result$: Observable<TData[] | null | undefined>,
        params: IQueryParamsWithFilter<TFilter>
    ): Observable<IListResult<TData>> =>
        result$.pipe(
            options.sortInMemory
                ? arrayToInMemorySortedListResult<TData, TFilter>(params, { disableFiltering: true })
                : arrayToListResult()
        );

    const load = (params: IQueryParamsWithFilter<TFilter>): Observable<IListResult<TData>> => {
        // Read on every load, because a getter without signals (e.g. over a decorator `@Input`) never updates the computed.
        const cmd = unwrapSignalLike(command);

        if (!cmd) {
            // Loads again as soon as a command is available.
            hasLoadedWithoutCommand = true;
            return toListResult(of([]), params);
        }

        // After a command switch, the reload replaces this load only after the debounce. Until then, results of the previous command must not be shown.
        const ofCurrentCommand = (result$: Observable<IListResult<TData>>) =>
            result$.pipe(filter(() => cmd === unwrapSignalLike(command)));

        if (!options.triggerQueryCommandWithFilter) {
            return ofCurrentCommand(commandToListResultObservable(cmd, params, options));
        }

        const isInitialFilter = isSameFilter(params.filter, initialFilter);

        // The arguments of an external result are unknown, so it only replaces the unfiltered data.
        if (hasExternalResult && isInitialFilter) {
            hasExternalResult = false;
            return ofCurrentCommand(toListResult(of(cmd.result), params));
        }

        // Triggering a running command would either be ignored or start later, when it is no longer recognizable as triggered by this select view source.
        // A command that cancels running triggers is triggered right away for an own run, and for a filter: an external run may never complete.
        if (cmd.busy && !(cancelsRunningOnTrigger(cmd) && (isCommandRunOwn || !isInitialFilter))) {
            let isWaiting = true;
            const stopWaiting = () => {
                if (isWaiting) {
                    isWaiting = false;
                    waitingLoadCount--;
                }
            };

            waitingLoadCount++;
            const waitForCommand$ = merge(cmd.completed$, externalResultWhileWaiting$).pipe(
                take(1),
                // Decide in a new macrotask, so triggers queued by `waitForRunning` start first.
                observeOn(asyncScheduler),
                tap(stopWaiting),
                switchMap(() => load(params)),
                finalize(stopWaiting)
            );

            // An external run may never complete (e.g. a store selection), so its latest result is shown in the meantime.
            return !isCommandRunOwn && hasCommandRunResult
                ? concat(ofCurrentCommand(toListResult(of(cmd.result), params)), waitForCommand$)
                : waitForCommand$;
        }

        hasExternalResult = false;
        isTriggeringCommand = true;
        const run: SelectViewSourceRun = { filter: params.filter };
        startingSelectViewSourceRun = run;
        try {
            const ownTriggerCountBefore = ownTriggerCount;
            const result = cmd.triggerAsync(params.filter as unknown as TArgs, {
                whenNotTriggeredBehavior: 'return-last-result',
            });
            // Without a run (e.g. `canExecute` is false), the promise returns the last result, which may belong to another filter.
            const hasStartedRun = ownTriggerCount !== ownTriggerCountBefore;
            if (hasStartedRun) {
                runningSelectViewSourceRuns.set(cmd, run);
            }
            const endRun = () => {
                if (runningSelectViewSourceRuns.get(cmd) === run) {
                    runningSelectViewSourceRuns.delete(cmd);
                }
            };
            // Recorded on the promise, because a newer load can unsubscribe this one before it settles.
            result.then((r) => {
                endRun();
                // A late result of a previous command must not change the state of the current one.
                if (cmd === subscribedCommand) {
                    lastKnownResult = r;
                }
                // `undefined` means the run was aborted.
                if (hasStartedRun && r !== undefined) {
                    resultsTriggeredBySelectViewSource.set(cmd, { result: r, filter: params.filter });
                }
            }, endRun);
            return ofCurrentCommand(toListResult(from(result), params));
        } finally {
            isTriggeringCommand = false;
            startingSelectViewSourceRun = undefined;
        }
    };

    const selectViewSource = createSelectViewSourceInternal<TData, TLabelKey, TQueryParams, TFilter>({
        ...config,
        loadFn: (params: IQueryParamsWithFilter<TFilter>) => defer(() => load(params)),
    } as TypedSelectViewSourceConfig<TData, TLabelKey, TQueryParams>);

    const initialFilter = selectViewSource.getQueryParams()?.filter;

    const reload = () => {
        // A waiting load decides on its own, so a refresh would load twice.
        if (waitingLoadCount > 0) {
            externalResultWhileWaiting$.next();
        } else {
            selectViewSource.refresh();
        }
    };

    subscriptionEffect(() => {
        const cmd = currentCommand();

        if (!cmd) {
            if (subscribedCommand) {
                // The items of the previous command must not stay selectable.
                subscribedCommand = undefined;
                untracked(() => reload());
            }
            return undefined;
        }

        // The initial load starts on its own, so only a switch to another command, or a first command after a load without one, needs a reload.
        const isCommandSwitch = hasHadCommand || hasLoadedWithoutCommand;
        hasHadCommand = true;

        return untracked(() => {
            subscribedCommand = cmd;

            // A result that exists already was produced elsewhere, e.g. by `withAutoTrigger` with a synchronous handler,
            // unless another select view source triggered it with a different filter.
            const resultTriggeredBySelectViewSource = resultsTriggeredBySelectViewSource.get(cmd);
            const isResultOfOtherFilter =
                resultTriggeredBySelectViewSource?.result === cmd.result &&
                !isSameFilter(resultTriggeredBySelectViewSource?.filter, initialFilter);

            isCommandRunOwn = false;
            externalSelectViewSourceRun = cmd.busy ? runningSelectViewSourceRuns.get(cmd) : undefined;
            lastKnownResult = cmd.result;
            hasExternalResult = cmd.result !== undefined && !isResultOfOtherFilter;
            hasCommandRunResult = cmd.result !== undefined && !isResultOfOtherFilter;

            const subscription = cmd.triggered$.subscribe(() => {
                isCommandRunOwn = isTriggeringCommand;
                if (isCommandRunOwn) {
                    ownTriggerCount++;
                }
                // Set while another select view source triggers the command, `undefined` for any other trigger.
                externalSelectViewSourceRun = isCommandRunOwn ? undefined : startingSelectViewSourceRun;
                hasCommandRunResult = false;
                if (!isCommandRunOwn) {
                    // An external run may return the same array again, changed in place.
                    lastKnownResult = noKnownResult;
                }
            });
            subscription.add(
                cmd.result$.subscribe((result) => {
                    // `withMutableResult` re-emits every result asynchronously, including the ones already known.
                    if (result === lastKnownResult) {
                        return;
                    }

                    lastKnownResult = result;
                    if (isExternalRunOfOtherFilter()) {
                        // `cmd.result` no longer holds an earlier external result, so it must not be shown.
                        hasExternalResult = false;
                        hasCommandRunResult = false;
                        return;
                    }

                    hasCommandRunResult = true;
                    if (isCommandRunOwn && cmd.busy) {
                        return;
                    }

                    hasExternalResult = true;
                    reload();
                })
            );

            if (options.triggerQueryCommandWithFilter) {
                subscription.add(registerCommandUsage(cmd));
            }

            if (isCommandSwitch) {
                reload();
            }

            return subscription;
        });
    });

    return selectViewSource;
}

type SelectViewSourceRun = { filter: unknown };

/** The run a select view source is starting at the moment. Set while it calls `triggerAsync`, so the others recognize it in `triggered$`. */
let startingSelectViewSourceRun: SelectViewSourceRun | undefined;

/** The run in progress of a command, if a select view source triggered it. Lets a select view source created during the run recognize it. */
const runningSelectViewSourceRuns = new WeakMap<object, SelectViewSourceRun>();

/**
 * The latest result a select view source triggered for a command, with its filter.
 * A new select view source (or one switching to the command) shows an existing result only if it was not loaded with another filter.
 */
const resultsTriggeredBySelectViewSource = new WeakMap<object, { result: unknown; filter: unknown }>();

/** Number of select view sources that trigger a command at the moment, to detect a shared command in dev mode. */
const commandUsageCount = new WeakMap<object, number>();

/**
 * Counts the usage of a command by a select view source that triggers it, and warns in dev mode when it is shared.
 * Returns the teardown that ends the usage.
 */
function registerCommandUsage(command: object): () => void {
    if (!isDevMode()) {
        return () => undefined;
    }

    const count = (commandUsageCount.get(command) ?? 0) + 1;
    commandUsageCount.set(command, count);
    if (count === 2) {
        console.warn(
            'selectViewSource.fromCommand: the same query command is used by more than one select view source. ' +
                'They share its result, so each run replaces the result of the others. Create a command for each select view source.',
            command
        );
    }

    return () => {
        const remaining = (commandUsageCount.get(command) ?? 1) - 1;
        if (remaining > 0) {
            commandUsageCount.set(command, remaining);
        } else {
            commandUsageCount.delete(command);
        }
    };
}

function cancelsRunningOnTrigger<TArgs, TResult>(command: AbstractCommand<TArgs, TResult>) {
    return command.options?.concurrentTriggerBehavior?.type === 'cancelRunning';
}

/**
 * Compares two filters shallowly, treating empty values (`undefined`, `null`, `''`) as not set.
 */
function isSameFilter(a: unknown, b: unknown): boolean {
    if (a === b) {
        return true;
    }

    const valuesOfA = getSetFilterValues(a);
    const valuesOfB = getSetFilterValues(b);
    return (
        !!valuesOfA &&
        !!valuesOfB &&
        valuesOfA.size === valuesOfB.size &&
        [...valuesOfA].every(([key, value]) => valuesOfB.has(key) && valuesOfB.get(key) === value)
    );
}

function getSetFilterValues(filter: unknown): Map<string, unknown> | undefined {
    if (filter === null || typeof filter !== 'object') {
        return undefined;
    }

    return new Map(Object.entries(filter).filter(([, value]) => value !== undefined && value !== null && value !== ''));
}

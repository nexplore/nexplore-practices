import { effect, untracked } from '@angular/core';
import { AbstractCommand, isTriggerAborted } from '@nexplore/practices-ng-commands';
import { subscriptionEffect } from '@nexplore/practices-ng-signals';
import { delay, EMPTY, filter, from, Observable, of, switchMap, take } from 'rxjs';
import { cancelsRunning, holdsResultFor, isEmptyFilter, isSameFilter } from './command-list-util';

type QueryCommand<TArgs, TData> = AbstractCommand<TArgs, TData[] | null | undefined>;
type QueryResult<TData> = TData[] | null | undefined;

/**
 * The latest run that a list view source (select or table) started, per command.
 * Lets the other list view sources of the same command recognize its result, so they don't trigger each other endlessly.
 */
const listViewSourceRuns = new WeakMap<AbstractCommand<any, any>, { owner: object; filter: unknown }>();

/**
 * Loads the result of a query command for the filter of one list view source (`selectViewSource.fromCommand`, and
 * `tableViewSource.fromCommand` with `triggerQueryCommandWithFilter`):
 * - shows `command.result` when the command produced it for the filter (see `AbstractCommand.lastInvokedWithArgs`),
 * - keeps showing its own result when another list view source of the command replaced it with the result of another filter,
 * - waits for a running run, unless the command cancels running runs and the filter is set,
 * - and otherwise triggers the command with the filter.
 *
 * A run of its own that is cancelled without a result keeps the data, or loads again after the run that replaced it.
 */
export function createCommandLoader<TArgs, TData>(currentCommand: () => QueryCommand<TArgs, TData> | undefined) {
    const owner = {};

    let runningOwnTrigger: { cmd: QueryCommand<TArgs, TData>; filter: unknown } | undefined;
    let loadedFilter: unknown;
    /** Set by `refresh()`: the next load triggers the command even though it holds the result for the filter. */
    let freshResultRequested = false;
    /** The result this list view source showed last, kept for when another list view source replaces it. */
    let shownResult: { cmd: QueryCommand<TArgs, TData>; filter: unknown; result: QueryResult<TData> } | undefined;

    const remember = (cmd: QueryCommand<TArgs, TData>, filter: unknown, result: QueryResult<TData>) => {
        shownResult = { cmd, filter, result };
    };

    /** The result belongs to another list view source of the command, which loaded it for another filter. */
    const isResultOfOtherListViewSource = (cmd: QueryCommand<TArgs, TData>) => {
        const run = listViewSourceRuns.get(cmd);
        return (
            run !== undefined &&
            run.owner !== owner &&
            run.filter === cmd.lastInvokedWithArgs &&
            !isSameFilter(run.filter, loadedFilter)
        );
    };

    /** Drops what a previous command delivers after the command changed, until the reload replaces the load. */
    const whileCurrent = <T>(cmd: QueryCommand<TArgs, TData>) => filter<T>(() => currentCommand() === cmd);

    const showLatestResult = (cmd: QueryCommand<TArgs, TData>, filter: unknown) => {
        remember(cmd, filter, cmd.result);
        return of(cmd.result);
    };

    const holdsOwnResultFor = (cmd: QueryCommand<TArgs, TData>, filter: unknown) =>
        shownResult?.cmd === cmd && isSameFilter(shownResult.filter, filter) && isResultOfOtherListViewSource(cmd);

    const isOwnTriggerRunningWith = (cmd: QueryCommand<TArgs, TData>, filter: unknown) =>
        runningOwnTrigger?.cmd === cmd && runningOwnTrigger.filter === filter;

    const mustWaitFor = (cmd: QueryCommand<TArgs, TData>, filter: unknown) =>
        cmd.busy && (isOwnTriggerRunningWith(cmd, filter) || !cancelsRunning(cmd) || isEmptyFilter(filter));

    const loadAfterCompletionOf = (cmd: QueryCommand<TArgs, TData>, filter: unknown): Observable<QueryResult<TData>> =>
        cmd.completed$.pipe(
            take(1),
            // Lets triggers queued by `waitForRunning` start first.
            delay(0),
            switchMap(() => load(filter))
        );

    const triggerWithFilter = (cmd: QueryCommand<TArgs, TData>, filter: unknown): Observable<QueryResult<TData>> => {
        listViewSourceRuns.set(cmd, { owner, filter });
        freshResultRequested = false;
        const ownTrigger = (runningOwnTrigger = { cmd, filter });
        const forgetOwnTrigger = () => {
            if (runningOwnTrigger === ownTrigger) {
                runningOwnTrigger = undefined;
            }
        };
        const run = triggerAndWatch(cmd, filter as TArgs);
        run.then(forgetOwnTrigger, forgetOwnTrigger);
        return from(run).pipe(
            whileCurrent(cmd),
            switchMap((outcome): Observable<QueryResult<TData>> => {
                switch (outcome.kind) {
                    case 'produced':
                        remember(cmd, filter, outcome.result);
                        return of(outcome.result);
                    case 'none':
                        // `command.result` belongs to other arguments.
                        remember(cmd, filter, []);
                        return of([]);
                    case 'aborted':
                        // Another run replaced it (`cancelRunning`): load again once that one completes. Otherwise keep the data.
                        return cmd.busy ? loadAfterCompletionOf(cmd, filter) : EMPTY;
                }
            })
        );
    };

    const load = (filter: unknown): Observable<QueryResult<TData>> => {
        const cmd = currentCommand();
        const mayShowLatestResult = !freshResultRequested;
        if (!cmd) {
            return of([]);
        }
        if (mayShowLatestResult && holdsResultFor(cmd, filter)) {
            return showLatestResult(cmd, filter);
        }
        if (mayShowLatestResult && holdsOwnResultFor(cmd, filter)) {
            return of(shownResult?.result);
        }
        if (mustWaitFor(cmd, filter)) {
            return loadAfterCompletionOf(cmd, filter);
        }
        return triggerWithFilter(cmd, filter);
    };

    return {
        /** Loads the result for the filter. */
        load(filter: unknown): Observable<QueryResult<TData>> {
            loadedFilter = filter;
            return load(filter);
        },
        /**
         * Lets the next load trigger the command even though it holds the result for the filter (`refresh()`).
         * Every load shows the result of the command again once one of them triggered it, e.g. a prefetch before the page load.
         */
        requestFreshResult() {
            freshResultRequested = true;
        },
        /** Records the filter of a load that doesn't go through `load()`, e.g. when the command is not triggered. */
        setLoadedFilter(filter: unknown) {
            loadedFilter = filter;
        },
        isResultOfOtherListViewSource,
    };
}

/** How a run that a list view source triggered ended. */
type RunOutcome<TResult> =
    /** The run was cancelled or never started: it has no result. */
    | { kind: 'aborted' }
    /** The run produced its result for the arguments. */
    | { kind: 'produced'; result: TResult | undefined }
    /** The run completed without a result for the arguments (e.g. an observable handler that completed without emitting). */
    | { kind: 'none' };

/**
 * Triggers the command and tells how the run ended. `ABORTED` is `undefined`, so `isTriggerAborted` tells it apart.
 * The run produced its result if `result$` emitted it for the arguments, or if `lastInvokedWithArgs` are the arguments when it ends
 * (`withMutableResult()` emits `result$` later). For a command that doesn't track its arguments, the result counts as produced.
 */
function triggerAndWatch<TArgs, TResult>(
    cmd: AbstractCommand<TArgs, TResult>,
    args: TArgs
): Promise<RunOutcome<TResult>> {
    let emitted = false;
    const subscription = cmd.result$.subscribe(() => {
        if (cmd.lastInvokedWithArgs === args) {
            emitted = true;
        }
    });
    const trigger = cmd.triggerAsync(args);
    trigger.finally(() => subscription.unsubscribe()).catch(() => undefined);
    return trigger.then((result): RunOutcome<TResult> => {
        if (isTriggerAborted(trigger)) {
            return { kind: 'aborted' };
        }
        const lastArgs = cmd.lastInvokedWithArgs;
        if (emitted || lastArgs === args || lastArgs === undefined) {
            return { kind: 'produced', result };
        }
        return { kind: 'none' };
    });
}

/**
 * Reloads the list view source when the command produces a result,
 * unless the result belongs to another list view source of the command that loaded it for another filter.
 */
export function reloadOnNewResults<TCommand extends AbstractCommand<any, any>>(
    currentCommand: () => TCommand | undefined,
    reload: () => void,
    isResultOfOtherListViewSource?: (cmd: TCommand) => boolean
) {
    subscriptionEffect(() => {
        const cmd = currentCommand();
        return cmd
            ? untracked(() =>
                  cmd.result$.subscribe(() => {
                      if (!isResultOfOtherListViewSource?.(cmd)) {
                          reload();
                      }
                  })
              )
            : undefined;
    });
}

/** Reloads the list view source when the signal or getter returns another command. */
export function reloadOnCommandChange<TCommand>(currentCommand: () => TCommand | undefined, reload: () => void) {
    let previous: { command: TCommand | undefined } | undefined;
    effect(() => {
        const cmd = currentCommand();
        if (previous && previous.command !== cmd) {
            untracked(reload);
        }
        previous = { command: cmd };
    });
}

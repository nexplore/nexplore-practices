import { untracked } from '@angular/core';
import { AbstractCommand } from '@nexplore/practices-ng-commands';
import { unwrapSignalLike, ValueOrGetter } from '@nexplore/practices-ng-common-util';
import { trace } from '@nexplore/practices-ng-logging';
import { subscriptionEffect } from '@nexplore/practices-ng-signals';
import { combineLatest, delay, EMPTY, from, Observable, of, startWith, switchMap, takeUntil } from 'rxjs';
import { filter, map, take, tap } from 'rxjs/operators';
import { IListResult, IQueryParamsWithFilter } from '../types';
import { arrayToInMemorySortedListResult, arrayToListResult } from './list-result-util';

export function commandToListResultObservable<TData, TArgs, TFilter = TArgs>(
    abstractCommand: AbstractCommand<TArgs, TData[] | null | undefined>,
    params: IQueryParamsWithFilter<TFilter>,
    options: { sortInMemory: boolean; triggerQueryCommandWithFilter: boolean; mayShowLatestResult?: boolean }
): Observable<IListResult<TData>> {
    if (options.triggerQueryCommandWithFilter) {
        return loadFromCommandWithFilter(abstractCommand, params.filter, options.mayShowLatestResult ?? true).pipe(
            options.sortInMemory
                ? arrayToInMemorySortedListResult<TData, TFilter>(params, { disableFiltering: true })
                : arrayToListResult()
        );
    } else {
        trace('commandToListResultObservable', 'subscribing to command result$', abstractCommand, params);
        const error$ = abstractCommand.error$.pipe(startWith(null));
        const result$ = abstractCommand.result$ as Observable<TData[]>;

        const completed$ = abstractCommand.completed$.pipe(
            tap(() => trace('commandToListResultObservable', 'completed'))
        );
        return combineLatest([error$, result$]).pipe(
            map(([e, r]) => {
                if (e) {
                    trace('commandToListResultObservable', 'error in query command', e);
                    throw e;
                } else {
                    trace('commandToListResultObservable', 'result in query command', r);
                    return r;
                }
            }),
            filter((r) => r instanceof Array),
            take(1),
            startWith(abstractCommand.result),
            options.sortInMemory
                ? arrayToInMemorySortedListResult<TData, TFilter>(params, { disableFiltering: true })
                : arrayToListResult(),
            takeUntil(completed$)
        );
    }
}

/**
 * Loads the result of a query command for the filter of a list view source:
 * shows `command.result` if the command produced it for that filter, waits for a run with other arguments to complete,
 * or triggers the command with the filter.
 *
 * @param mayShowLatestResult `false` to trigger the command even though it holds the result for the filter (e.g. on `refresh()`).
 */
export function loadFromCommandWithFilter<TData, TArgs>(
    command: AbstractCommand<TArgs, TData[] | null | undefined>,
    filter: unknown,
    mayShowLatestResult: boolean
): Observable<TData[] | null | undefined> {
    if (mayShowLatestResult && holdsResultFor(command, filter)) {
        trace('loadFromCommandWithFilter', 'showing the result of the command', command, filter);
        return of(command.result);
    }
    const loadAfterCompletion = () =>
        command.completed$.pipe(
            take(1),
            // Lets triggers queued by `waitForRunning` start first.
            delay(0),
            switchMap(() => loadFromCommandWithFilter(command, filter, mayShowLatestResult))
        );
    if (command.busy && !cancelsRunning(command)) {
        trace('loadFromCommandWithFilter', 'waiting for the running command', command, filter);
        return loadAfterCompletion();
    }
    trace('loadFromCommandWithFilter', 'triggering the command with the filter', command, filter);
    return from(
        command.triggerAsync(filter as TArgs, {
            whenNotTriggeredBehavior: 'return-last-result',
        })
    ).pipe(
        switchMap((result) => {
            if (!isAbortedRun(command, filter, result)) {
                return of(result);
            }
            // Another run replaced this one (`cancelRunning`): load again once it completes. Otherwise keep the data.
            return command.busy ? loadAfterCompletion() : EMPTY;
        })
    );
}

/**
 * Whether the `triggerAsync` call with the filter settled with `ABORTED` (`undefined`) and produced no result for it,
 * e.g. because its run was cancelled.
 */
export function isAbortedRun(command: AbstractCommand<any, any>, filter: unknown, result: unknown): boolean {
    return result === undefined && command.lastInvokedWithArgs !== filter;
}

/** Refreshes the list view source whenever the command (of the signal or getter) produces a result. */
export function refreshListViewSourceWhenCommandTriggered(
    commandSignal: ValueOrGetter<AbstractCommand<any, any>>,
    refresh: () => void
) {
    subscriptionEffect(() => {
        const commandValue = unwrapSignalLike(commandSignal);
        return commandValue ? untracked(() => commandValue.result$.subscribe(() => refresh())) : undefined;
    });
}

/** Whether the command produced its `result` for the filter, see `AbstractCommand.lastInvokedWithArgs`. */
export function holdsResultFor<TArgs, TResult>(command: AbstractCommand<TArgs, TResult>, filter: unknown): boolean {
    return hasProducedResult(command) && isSameFilter(command.lastInvokedWithArgs, filter);
}

function hasProducedResult<TArgs, TResult>(command: AbstractCommand<TArgs, TResult>): boolean {
    return command.result !== undefined || command.lastInvokedWithArgs !== undefined;
}

export function cancelsRunning<TArgs, TResult>(command: AbstractCommand<TArgs, TResult>): boolean {
    return command.options?.concurrentTriggerBehavior?.type === 'cancelRunning';
}

/** Whether the filter object sets no value. Values that are not objects set none. */
export function isEmptyFilter(filter: unknown): boolean {
    return setFilterValues(filter).length === 0;
}

/**
 * Compares the arguments of a run with a filter, treating empty values (`undefined`, `null`, `''`) as not set.
 * - Two values that are not objects (e.g. the number filter of a table) are compared with `===`.
 * - A filter that is not an object (and not empty) only matches the same value.
 * - Otherwise the objects are compared shallowly. Arguments that are not an object (e.g. an id passed by an external trigger)
 *   count as setting nothing, so they match a filter that sets nothing.
 */
export function isSameFilter(a: unknown, b: unknown): boolean {
    if (!isObject(a) && !isObject(b)) {
        return a === b || (isEmptyValue(a) && isEmptyValue(b));
    }
    if (!isObject(b) && !isEmptyValue(b)) {
        return false;
    }
    const x = setFilterValues(a);
    const y = setFilterValues(b);
    return x.length === y.length && x.every(([key, value]) => y.some(([k, v]) => k === key && v === value));
}

function setFilterValues(filter: unknown): [string, unknown][] {
    return isObject(filter) ? Object.entries(filter).filter(([, v]) => !isEmptyValue(v)) : [];
}

function isObject(value: unknown): value is object {
    return value !== null && typeof value === 'object';
}

function isEmptyValue(value: unknown): boolean {
    return value === undefined || value === null || value === '';
}

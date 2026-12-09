import type { AbstractCommand } from '@nexplore/practices-ng-commands';
import { trace } from '@nexplore/practices-ng-logging';
import type { Observable } from 'rxjs';
import { combineLatest, startWith, takeUntil } from 'rxjs';
import { filter, map, take, tap } from 'rxjs/operators';
import type { IListResult, IQueryParamsWithFilter } from '../types';
import { arrayToInMemorySortedListResult, arrayToListResult } from './list-result-util';

/** Shows the latest and the next result of the command, without triggering it. */
export function commandToListResultObservable<TData, TArgs, TFilter = TArgs>(
    abstractCommand: AbstractCommand<TArgs, TData[] | null | undefined>,
    params: IQueryParamsWithFilter<TFilter>,
    options: { sortInMemory: boolean }
): Observable<IListResult<TData>> {
    trace('commandToListResultObservable', 'subscribing to command result$', abstractCommand, params);
    const error$ = abstractCommand.error$.pipe(startWith(null));
    const result$ = abstractCommand.result$ as Observable<TData[]>;

    const completed$ = abstractCommand.completed$.pipe(tap(() => trace('commandToListResultObservable', 'completed')));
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

/** Whether the filter sets no value: an empty value (`undefined`, `null`, `''`), or an object without set values. */
export function isEmptyFilter(filter: unknown): boolean {
    return isObject(filter) ? setFilterValues(filter).length === 0 : isEmptyValue(filter);
}

/**
 * Compares the arguments of a run with a filter, treating empty values (`undefined`, `null`, `''`) as not set.
 * - A filter that is a value (e.g. the number filter of a table) only matches the same value.
 * - An empty filter that is not an object (`undefined`, `null`, `''`) only matches arguments that set nothing.
 * - Otherwise the objects are compared shallowly. Arguments that are not an object (e.g. an id passed by an external trigger)
 *   count as setting nothing, so they match an object filter that sets nothing (`{}`).
 */
export function isSameFilter(a: unknown, b: unknown): boolean {
    if (!isObject(b)) {
        return isEmptyValue(b) ? isEmptyFilter(a) : a === b;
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

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { enhance, firstOrDefaultFromMaybeAsync } from '@nexplore/practices-ng-common-util';
import { trace } from '@nexplore/practices-ng-logging';
import { combineLatest } from 'rxjs';
import { map } from 'rxjs/operators';
import { resultOrThrowIfCancelled } from '../../commands/command-impl';
import type { Command, CommandAsyncHandlerArg, QueryCommand, QueryOptions } from '../../commands/command.types';
import { createQueryCommand } from './command-query-util';

/**
 * @experimental
 * Creates a query command which is interdependent with the provided source command.
 *
 * - When it is triggered, it will first trigger the source command with the provided arguments and await the result.
 * - After that, it will call the handler with the result of the source command.
 * - Alternatively, when the source command gets triggered by **someone else**, the query command will be triggered with the latest result of the source command.
 *   If the query command is busy at that time, it is triggered with that result once it is no longer busy, unless its handler already got it.
 *
 * If triggered while already running, the command will be canceled and re-triggered with the new arguments, unless the arguments are the same.
 *
 * Automatically registers the status in the `StatusHubService`.
 *
 * @param sourceCommand The source command that will be used to trigger the command.
 * @param handler The handler function that will be called when the command is triggered.
 * @param options Options for the command.
 */
export function createQueryCommandWithCommandInterdependency<TSourceResult, TResult, TSourceArgs = void>(
    sourceCommand: Command<TSourceArgs, TSourceResult>,
    handler: CommandAsyncHandlerArg<TSourceResult, TResult>,
    options?: QueryOptions<TSourceArgs>
): QueryCommand<TSourceArgs, TResult> {
    let overrideSourceResultState: { args: TSourceResult; resultNumber: number } | undefined;
    /** Counts the results of the source command, so a result counts even when it equals an earlier one (e.g. `void`). */
    let sourceResultCount = 0;
    let latestSourceResult: TSourceResult | undefined;
    /** The number of the latest source result that the handler got. */
    let handledSourceResultNumber = 0;
    /**
     * The result of its own source run when `result$` of the source command did not emit it yet
     * (e.g. `withMutableResult()` emits later). Its emission then counts as handled.
     */
    let ownSourceResultToCome: { value: TSourceResult } | undefined;

    const innerHandler = (args: TSourceArgs, abortSignal: AbortSignal) => {
        ownSourceResultToCome = undefined;
        if (overrideSourceResultState) {
            const { args: sourceResult, resultNumber } = overrideSourceResultState;
            overrideSourceResultState = undefined;
            handledSourceResultNumber = resultNumber;
            return firstOrDefaultFromMaybeAsync(handler(sourceResult, abortSignal), null);
        } else {
            const sourceResultCountBefore = sourceResultCount;
            return resultOrThrowIfCancelled(sourceCommand.triggerAsync(args, { abortSignal })).then((sourceResult) => {
                const emitted = sourceResultCount > sourceResultCountBefore && latestSourceResult === sourceResult;
                if (!emitted) {
                    ownSourceResultToCome = { value: sourceResult as TSourceResult };
                }
                // The latest source result is the one of this run.
                handledSourceResultNumber = sourceResultCount;
                return firstOrDefaultFromMaybeAsync(handler(sourceResult as TSourceResult, abortSignal), null);
            });
        }
    };
    const queryCommand = createQueryCommand(innerHandler, options, {
        isCancellable: true,
        concurrentTriggerBehavior: {
            type: 'cancelRunning',
            onlyWhenParamsChanged: true,
        },
        status: {
            statusCategory: 'query',
        },
    });

    const triggerWithLatestSourceResult = () => {
        const override = { args: latestSourceResult as TSourceResult, resultNumber: sourceResultCount };
        overrideSourceResultState = override;
        trace('QueryCommand', 'Triggered by source command', { latestSourceResult, queryCommand, sourceCommand });
        queryCommand.trigger(null as TSourceArgs); // Seems hacky, but we know that the sourceCommand is not triggered with any args
        // The run takes the override when it starts. A trigger that started no run (e.g. `beforeExecuteHandler`) leaves it.
        if (overrideSourceResultState === override) {
            overrideSourceResultState = undefined;
        }
    };

    sourceCommand.result$.pipe(takeUntilDestroyed()).subscribe((sourceResult) => {
        sourceResultCount++;
        latestSourceResult = sourceResult;
        if (ownSourceResultToCome && ownSourceResultToCome.value === sourceResult) {
            ownSourceResultToCome = undefined;
            // Handled, unless another source result came before it.
            if (handledSourceResultNumber === sourceResultCount - 1) {
                handledSourceResultNumber = sourceResultCount;
                return;
            }
        }
        // While busy, the result is handled once the query command is no longer busy, unless its own run handles it.
        if (!queryCommand.busy) {
            triggerWithLatestSourceResult();
        }
    });

    const queryCommandBusy$ = queryCommand.busy$;
    const sourceCommandBusy$ = sourceCommand.busy$;

    queryCommandBusy$.pipe(takeUntilDestroyed()).subscribe((busy) => {
        if (busy) {
            return;
        }
        // Deferred, so the run that just ended reports its completion first, and a run that starts meanwhile handles it.
        queueMicrotask(() => {
            if (!queryCommand.busy && handledSourceResultNumber < sourceResultCount) {
                triggerWithLatestSourceResult();
            }
        });
    });

    enhance(queryCommand, {
        busy$: combineLatest([queryCommandBusy$, sourceCommandBusy$]).pipe(
            map(([queryBusy, sourceBusy]) => queryBusy || sourceBusy)
        ),
    });

    return queryCommand as QueryCommand<TSourceArgs, TResult>;
}

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { enhance, firstOrDefaultFromMaybeAsync } from '@nexplore/practices-ng-common-util';
import { trace } from '@nexplore/practices-ng-logging';
import { combineLatest } from 'rxjs';
import { map } from 'rxjs/operators';
import { resultOrThrowIfCancelled } from '../../commands/command-impl';
import { Command, CommandAsyncHandlerArg, QueryCommand, QueryOptions } from '../../commands/command.types';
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
    let overrideSourceResultState: { args: TSourceResult } | undefined;
    /** The source result the handler was called with last. */
    let handledSourceResult: { value: TSourceResult } | undefined;
    /** The latest source result produced while the query command was busy. */
    let missedSourceResult: { value: TSourceResult } | undefined;

    const callHandler = (sourceResult: TSourceResult, abortSignal: AbortSignal) => {
        handledSourceResult = { value: sourceResult };
        return firstOrDefaultFromMaybeAsync(handler(sourceResult, abortSignal), null);
    };
    const innerHandler = (args: TSourceArgs, abortSignal: AbortSignal) => {
        if (overrideSourceResultState) {
            const sourceResult = overrideSourceResultState.args;
            overrideSourceResultState = undefined;
            return callHandler(sourceResult, abortSignal);
        } else {
            return resultOrThrowIfCancelled(sourceCommand.triggerAsync(args, { abortSignal })).then((sourceResult) =>
                callHandler(sourceResult as TSourceResult, abortSignal)
            );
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

    const triggerWithSourceResult = (sourceResult: TSourceResult) => {
        overrideSourceResultState = { args: sourceResult };
        trace('QueryCommand', 'Triggered by source command', { sourceResult, queryCommand, sourceCommand });
        queryCommand.trigger(null as any); // Seems hacky, but we know that the sourceCommand is not triggered with any args
    };

    sourceCommand.result$.pipe(takeUntilDestroyed()).subscribe((sourceResult) => {
        if (queryCommand.busy) {
            // Handled once the query command is no longer busy, unless its own run handles it.
            missedSourceResult = { value: sourceResult };
        } else {
            triggerWithSourceResult(sourceResult);
        }
    });

    const queryCommandBusy$ = queryCommand.busy$;
    const sourceCommandBusy$ = sourceCommand.busy$;

    queryCommandBusy$.pipe(takeUntilDestroyed()).subscribe((busy) => {
        const missed = missedSourceResult;
        if (busy || !missed) {
            return;
        }
        missedSourceResult = undefined;
        if (!handledSourceResult || handledSourceResult.value !== missed.value) {
            triggerWithSourceResult(missed.value);
        }
    });

    enhance(queryCommand, {
        busy$: combineLatest([queryCommandBusy$, sourceCommandBusy$]).pipe(
            map(([queryBusy, sourceBusy]) => queryBusy || sourceBusy)
        ),
    });

    return queryCommand as QueryCommand<TSourceArgs, TResult>;
}

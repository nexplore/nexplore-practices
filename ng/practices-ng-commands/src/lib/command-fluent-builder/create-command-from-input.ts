import { inject, Injector, runInInjectionContext } from '@angular/core';
import { deepMerge } from '@nexplore/practices-ng-common-util';
import { trace } from '@nexplore/practices-ng-logging';
import { runWithoutStatus, StatusHubService } from '@nexplore/practices-ng-status';
import { AbstractCommand } from '../commands/abstract-command';
import { CommandImpl, resultOrThrowIfCancelled } from '../commands/command-impl';
import type { ILegacyCommand } from '../commands/command-internal.types';
import type { Command, CommandInput, CommandOptions } from '../commands/command.types';
import { createCommandWithSignalsAndStatus } from '../commands/create-command-with-signals-and-status-util';
import { triggerLegacyCommandAsync } from '../commands/legacy-command-util';

/**
 * Returns a command from the provided input, which can be a command, a function, or an observable.
 * - If the input is a command, it will be returned as is, unless options are provided.
 * - If the input is a function, it will be wrapped in a command.
 * - If the input inherits AbstractCommand, it will be wrapped in a command.
 * - If `options` are provided, the command will be wrapped with the provided options.
 * - if `mapArguments` is provided, the input will be wrapped in a command that maps the arguments before calling the input.
 *
 * @param commandInput
 * @param options
 */
export function createCommandFromInput<TInnerArgs, TResult, TArgs = TInnerArgs>(
    commandInput: CommandInput<TInnerArgs, TResult>,
    options?: CommandOptions<TArgs> & {
        mapArguments?: (args: TArgs) => TInnerArgs;
    }
): Command<TArgs, TResult> {
    const mergedOptions = deepMerge({ isCancellable: true, status: options?.status ?? { silent: true } }, options);

    trace('Command', 'Creating command from input', { commandInput, options, mergedOptions });

    // The casts to Command<TArgs, TResult> below: a cancelled run resolves to undefined (or null for a legacy command), and
    // without mapArguments, TArgs is TInnerArgs. The type of the returned command does not model either.
    const mapArguments = options?.mapArguments;
    if (mapArguments) {
        return createCommandWithSignalsAndStatus((args: TArgs, abort: AbortSignal) => {
            if (commandInput instanceof AbstractCommand) {
                return resultOrThrowIfCancelled(commandInput.triggerAsync(mapArguments(args), { abortSignal: abort }));
            } else if (typeof commandInput === 'function') {
                return commandInput(mapArguments(args), abort);
            } else if (isLegacyCommandLike(commandInput)) {
                return triggerLegacyCommandAsync(commandInput, mapArguments(args), abort);
            } else {
                throw new Error('Cannot map arguments for the provided input');
            }
        }, mergedOptions) as unknown as Command<TArgs, TResult>;
    } else if (commandInput instanceof CommandImpl && !options) {
        return commandInput;
    } else if (commandInput instanceof AbstractCommand) {
        const injector = commandInput instanceof CommandImpl ? commandInput.injector : inject(Injector);
        return runInInjectionContext(injector, () => {
            const statusHub = inject(StatusHubService);
            return createCommandWithSignalsAndStatus(
                (args: TArgs, abort: AbortSignal) =>
                    runWithoutStatus(
                        () =>
                            resultOrThrowIfCancelled(
                                commandInput.triggerAsync(args as unknown as TInnerArgs, { abortSignal: abort })
                            ),
                        statusHub
                    ),
                deepMerge({ status: (commandInput.options as unknown as CommandOptions<TArgs>)?.status }, mergedOptions)
            ) as unknown as Command<TArgs, TResult>;
        });
    } else if (isLegacyCommandLike(commandInput)) {
        // Check if the command is a legacy command (TODO: This is temporary, until all commands are migrated)
        const legacyCommand = commandInput as unknown as ILegacyCommand<TArgs, TResult>;

        const statusHub = inject(StatusHubService);

        trace('Command', 'Creating command from legacy command');

        return createCommandWithSignalsAndStatus(
            (args: TArgs, abort: AbortSignal) =>
                runWithoutStatus(() => {
                    return triggerLegacyCommandAsync(legacyCommand, args, abort);
                }, statusHub),
            deepMerge({ status: legacyCommand.options }, mergedOptions)
        ) as unknown as Command<TArgs, TResult>;
    } else {
        return createCommandWithSignalsAndStatus(commandInput, mergedOptions) as unknown as Command<TArgs, TResult>;
    }
}

function isLegacyCommandLike<TArgs, TResult>(
    commandInput: Function | ILegacyCommand<TArgs, TResult>
): commandInput is ILegacyCommand<TArgs, TResult> {
    return 'trigger' in commandInput && 'error$' in commandInput && 'result$' in commandInput;
}

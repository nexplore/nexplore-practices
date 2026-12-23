import type { CommandTriggerOptions } from '@nexplore/practices-ng-commands';
import { AbstractCommand } from '@nexplore/practices-ng-commands';
import { firstValueFromMaybeAsync } from '@nexplore/practices-ng-common-util';

import { Subscription, takeUntil } from 'rxjs';
import { LegacyCommandBase } from './command-base';
import type { CombinedCommandInput } from './command-interface.types';
import type { LegacyCommandTriggerOptions } from './command.types';

type LegacyCommandWithTriggerAsync<TArgs, TResult> = LegacyCommandBase<TArgs, TResult> & {
    triggerAsync: (args: TArgs | undefined, triggerOptions: unknown) => Promise<TResult>;
};

/**
 * Triggers the command and waits for the result asynchronously. Throws an error if the action fails.
 *
 * If the command is a function, it will be called with the provided arguments.
 *
 * @param command The command to trigger.
 * @param args The arguments to pass to the command.
 * @param triggerOptions Optional options to override the default options of the command.
 * @returns A promise with the result of the command.
 */
export async function tryTriggerCommandAsync<TArgs, TResult>(
    command: CombinedCommandInput<TArgs, TResult>,
    args?: TArgs,
    triggerOptions?: CommandTriggerOptions | LegacyCommandTriggerOptions<TArgs>
): Promise<TResult | false | null | undefined> {
    if (command instanceof Function) {
        return await firstValueFromMaybeAsync(
            command(args as TArgs, (triggerOptions as CommandTriggerOptions | undefined)?.abortSignal as AbortSignal)
        );
    }

    if (command instanceof AbstractCommand) {
        return await command.triggerAsync(args as TArgs, triggerOptions as CommandTriggerOptions);
    }

    if (command instanceof LegacyCommandBase) {
        if ('triggerAsync' in command && command.triggerAsync) {
            // A subclass can have a `triggerAsync` method, which `LegacyCommandBase` does not declare
            return await (command as LegacyCommandWithTriggerAsync<TArgs, TResult>).triggerAsync(args, triggerOptions);
        }
        return await new Promise((resolve, reject) => {
            const subscription = new Subscription();

            subscription.add(
                command.result$.pipe(takeUntil(command.completed$)).subscribe((result) => {
                    resolve(result);
                })
            );

            subscription.add(
                command.error$.pipe(takeUntil(command.completed$)).subscribe((e) => {
                    reject(e);
                })
            );

            const wasTriggered = command.trigger(args, triggerOptions as LegacyCommandTriggerOptions<TArgs>);

            if (!wasTriggered) {
                subscription.unsubscribe();
                resolve(null);
            }
        });
    } else return null;
}

/* eslint-disable @typescript-eslint/no-explicit-any -- public API: parameter and return types of an exported function, see #161 */
export function tryTriggerCommand(
    command: CombinedCommandInput,
    args?: any,
    triggerOptions?: CommandTriggerOptions | LegacyCommandTriggerOptions<any>
): any {
    /* eslint-enable @typescript-eslint/no-explicit-any */
    if (command instanceof Function) {
        return command(args, (triggerOptions as CommandTriggerOptions)?.abortSignal ?? new AbortSignal());
    }

    if (command instanceof AbstractCommand) {
        return command.trigger(args, triggerOptions as CommandTriggerOptions);
    }

    if (command instanceof LegacyCommandBase) {
        return command.trigger(args, triggerOptions as LegacyCommandTriggerOptions<unknown>);
    }
}

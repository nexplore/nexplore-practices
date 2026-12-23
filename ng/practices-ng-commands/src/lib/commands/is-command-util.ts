import { CommandImpl } from './command-impl';
import type { Command } from './command.types';

/**
 * Returns whether the provided value is a command.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: parameter type of an exported function, see #161
export function isCommand<TArgs, TResult>(value: any): value is Command<TArgs, TResult> {
    return value instanceof CommandImpl;
}

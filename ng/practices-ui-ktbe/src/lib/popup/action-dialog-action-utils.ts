// Internal helpers of the action dialog, kept in their own file so that the package index does not export them.
import { AbstractCommand } from '@nexplore/practices-ng-commands';
import type { CombinedCommandInput } from '@nexplore/practices-ui';
import { LegacyCommandBase } from '@nexplore/practices-ui';

/**
 * Whether the value of an action is something to execute (a function, a command or a legacy command) rather than the
 * plain result of the action (e.g. `CANCEL: false`).
 */
export function isActionCommandInput(value: unknown): value is CombinedCommandInput<unknown, unknown> {
    if (typeof value === 'function' || value instanceof AbstractCommand || value instanceof LegacyCommandBase) {
        return true;
    }
    // Like `command.fromInput`, also accept legacy commands that do not extend LegacyCommandBase (e.g. from a second
    // copy of the package)
    return typeof value === 'object' && value !== null && 'trigger' in value && 'error$' in value && 'result$' in value;
}

/**
 * The action a preset created command options for, keyed by the options object of that action (e.g. the `DELETE` entry
 * of `actionCommandOptions`). The options of a preset only apply to the action it created: an action the caller replaced
 * (e.g. `actions: { ...preset.actions, DELETE: myCommand }`) is used as before 14.0.0, without the options of the preset.
 * Keyed by the options of each action rather than by `actionCommandOptions` itself, so that a copy of
 * `actionCommandOptions` (e.g. `{ ...preset.actionCommandOptions }`) keeps the registration.
 */
const presetActionByCommandOptions = new WeakMap<object, unknown>();

/** Registers the actions a preset created its `actionCommandOptions` for. Returns the options. */
export function registerPresetCommandOptions<T extends Record<string, unknown>>(
    commandOptions: T,
    actions: Record<string, unknown>
): T {
    for (const [key, options] of Object.entries(commandOptions)) {
        if (typeof options === 'object' && options !== null && key in actions) {
            presetActionByCommandOptions.set(options, actions[key]);
        }
    }
    return commandOptions;
}

/** The command options of `actionCommandOptions` for the action, unless a preset created them for another action. */
export function getActionCommandOptions<T>(
    actionCommandOptions: Readonly<Record<string, T | undefined>> | undefined,
    key: string,
    action: unknown
): T | undefined {
    const options = actionCommandOptions?.[key];
    if (
        typeof options === 'object' &&
        options !== null &&
        presetActionByCommandOptions.has(options) &&
        presetActionByCommandOptions.get(options) !== action
    ) {
        return undefined;
    }
    return options;
}

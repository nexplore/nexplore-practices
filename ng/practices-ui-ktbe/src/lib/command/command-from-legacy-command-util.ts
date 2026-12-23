import type { Command } from '@nexplore/practices-ng-commands';
import { command } from '@nexplore/practices-ng-commands';
import type { CombinedCommandInput } from '@nexplore/practices-ui';
import { LegacyCommandBase, tryTriggerCommandAsync } from '@nexplore/practices-ui';
import type { StatusProgressOptions } from '@nexplore/practices-ng-status';

export function commandFromLegacyCommand(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: exported helper for legacy commands of any type, see #161
    commandInput: CombinedCommandInput<any, any>
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: see above, see #161
): Command<any, any> {
    if (commandInput instanceof LegacyCommandBase) {
        return command.fromInput((args: unknown) => tryTriggerCommandAsync(commandInput, args), {
            ...commandInput,
            status: commandInput as StatusProgressOptions,
        });
    } else {
        return command.fromInput(commandInput);
    }
}

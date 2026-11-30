import { Directive, effect, forwardRef, inject, input, linkedSignal, untracked } from '@angular/core';
import { CommandOptions, PuiClickCommandDirective } from '@nexplore/practices-ng-commands';
import { StatusProgressOptions } from '@nexplore/practices-ng-status';
import {
    CombinedCommandInput,
    DestroyService,
    LegacyCommandBase,
    LegacyCommandOptionsWithDeprecations,
} from '@nexplore/practices-ui';
import { PuiLegacyClickCommandDirective } from './legacy-click-command.directive';

type ExtractArgs<TCommandInput> = TCommandInput extends CombinedCommandInput<infer TArgs, any> ? TArgs : never;

type CombinedCommandOptions<TCommandInput> =
    CommandOptions<ExtractArgs<TCommandInput>> | LegacyCommandOptionsWithDeprecations<ExtractArgs<TCommandInput>>;

const MAPPED_STATUS_OPTION_KEYS = [
    'autohide',
    'statusCategory',
    'silent',
    'errorMessage',
    'successMessage',
    'progressMessage',
    'blocking',
] as const satisfies ReadonlyArray<keyof StatusProgressOptions>;

// type CombinedCommandOptions<TCommandInput> = TCommandInput extends ILegacyCommand
//     ? LegacyCommandOptions<ExtractArgs<TCommandInput>>
//     : TCommandInput extends CommandInput<ExtractArgs<TCommandInput>>
//     ? CommandOptions<ExtractArgs<TCommandInput>>
//     : LegacyCommandOptionsWithDeprecations<ExtractArgs<TCommandInput>>;

/**
 * @internal Used only while migrating to the new command system
 *
 * TODO: Remove once all usages are migrated to the new command system
 */
@Directive({
    selector: '[puiMigratingClickCommandHostDirective]',
    standalone: true,
    providers: [DestroyService],
    hostDirectives: [forwardRef(() => PuiLegacyClickCommandDirective), PuiClickCommandDirective],
})
export class PuiMigratingClickCommandHostDirective<
    TArgs,
    TResult,
    TCommandInput extends CombinedCommandInput<TArgs, TResult>,
> {
    private readonly _modernClickCommandDirective =
        inject<PuiClickCommandDirective<TArgs, TResult>>(PuiClickCommandDirective);
    private readonly _legacyClickCommandDirective =
        inject<PuiLegacyClickCommandDirective<TArgs, TResult>>(PuiLegacyClickCommandDirective);

    readonly clickCommand = input<TCommandInput | undefined | null>(undefined);

    readonly commandArgs = input<NoInfer<TArgs> | undefined | null>(undefined);

    readonly commandOptions = input<CombinedCommandOptions<NoInfer<TCommandInput>> | undefined | null>(undefined);

    /** The click command currently in effect (bound via `clickCommand` or set via `setClickCommand`). */
    private readonly _currentClickCommand = linkedSignal<TCommandInput | undefined | null>(() => this.clickCommand());

    constructor() {
        effect(() => {
            const v = this._currentClickCommand();
            untracked(() => {
                if (v instanceof LegacyCommandBase) {
                    this._legacyClickCommandDirective.command = v;
                } else {
                    this._modernClickCommandDirective.commandInputSignal.set(v ?? null);
                }
            });
        });

        effect(() => {
            const v = this.commandArgs();
            untracked(() => {
                this._legacyClickCommandDirective.currentCommandArgs.set(v);
                this._modernClickCommandDirective.commandArgsSignal.set(v ?? null);
            });
        });

        effect(() => {
            const v = this.commandOptions();
            untracked(() => this._applyCommandOptions(v));
        });
    }

    /** Sets the click command programmatically (e.g. from a directive using this one as host directive). */
    setClickCommand(v: TCommandInput | undefined | null) {
        this._currentClickCommand.set(v);
    }

    private _applyCommandOptions(v: CombinedCommandOptions<NoInfer<TCommandInput>> | undefined | null) {
        const legacyOptions = v as LegacyCommandOptionsWithDeprecations<TArgs> | undefined | null;
        let modernOptions = v as CommandOptions<TArgs> | undefined | null;

        this._legacyClickCommandDirective.currentCommandOptions.set(legacyOptions);

        if (legacyOptions && modernOptions && !modernOptions.status) {
            for (const key of MAPPED_STATUS_OPTION_KEYS) {
                if (legacyOptions[key] !== undefined) {
                    modernOptions = {
                        ...modernOptions,
                        status: {
                            ...modernOptions.status,
                            [key]: legacyOptions[key],
                        },
                    };
                }
            }
        } else if (modernOptions?.status) {
            this._legacyClickCommandDirective.currentCommandOptions.set({
                ...legacyOptions,
                ...modernOptions.status,
            } as LegacyCommandOptionsWithDeprecations<TArgs>);
        }

        this._modernClickCommandDirective.commandOptionsSignal.set(modernOptions);
    }
}

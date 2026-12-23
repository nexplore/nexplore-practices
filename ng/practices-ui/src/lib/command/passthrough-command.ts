import { combineLatest, defer, EMPTY, map, shareReplay, startWith } from 'rxjs';
import { LegacyCommandBase } from './command-base';
import type { LegacyCommandOptions, LegacyCommandTriggerOptions } from './command.types';

/** Links the command with another command, adding default options */
export class PassthroughCommand<TArgs = void, TResult = void> extends LegacyCommandBase<TArgs, TResult> {
    public readonly result$ = this.baseCommand.result$;
    public readonly triggered$ = this.baseCommand.triggered$;
    public readonly completed$ = this.baseCommand.completed$;
    public readonly busy$ = this.baseCommand.busy$;
    public readonly error$ = this.baseCommand.error$;

    public readonly canExecute$ = this.defaultOptions?.canExecute$
        ? combineLatest([this.baseCommand.canExecute$, defer(() => this.defaultOptions?.canExecute$ ?? EMPTY)]).pipe(
              map(([a, b]) => (a === undefined || a === true) && (b === undefined || b === true)),
              startWith(true),
              shareReplay({ bufferSize: 1, refCount: true })
          )
        : this.baseCommand.canExecute$;

    public cancel = this.baseCommand.cancel;

    public get busy() {
        return this.baseCommand.busy;
    }

    public get canExecute() {
        return this.baseCommand.canExecute;
    }

    public readonly options: LegacyCommandOptions<TArgs>;

    constructor(
        private baseCommand: LegacyCommandBase<TArgs, TResult>,
        private defaultOptions: LegacyCommandOptions<TArgs>
    ) {
        super();

        this.options = {
            ...defaultOptions,
            ...baseCommand.options,
            beforeExecuteHandler:
                baseCommand.options?.beforeExecuteHandler && defaultOptions?.beforeExecuteHandler
                    ? (args) => {
                          const canExecute = baseCommand.options?.beforeExecuteHandler?.(args);
                          if (canExecute === false) {
                              return false;
                          }

                          return defaultOptions?.beforeExecuteHandler?.(args);
                      }
                    : (baseCommand.options?.beforeExecuteHandler ?? defaultOptions?.beforeExecuteHandler),

            afterExecuteHandler:
                baseCommand.options?.afterExecuteHandler && defaultOptions?.afterExecuteHandler
                    ? (args) => {
                          defaultOptions.afterExecuteHandler?.(args);
                          baseCommand.options?.afterExecuteHandler?.(args);
                      }
                    : (baseCommand.options?.afterExecuteHandler ?? defaultOptions?.afterExecuteHandler),
        };
    }

    public trigger: (args?: TArgs, overrideOptions?: LegacyCommandTriggerOptions<TArgs>) => boolean = (
        args,
        overrideOptions
    ) => {
        if (this.canExecute) {
            return this.baseCommand.trigger(args, overrideOptions ?? this.options);
        }
        return false;
    };
}

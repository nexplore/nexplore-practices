import type { Observable } from 'rxjs';
import type { AbstractCommandOptions } from './command-internal.types';
import type { CommandAfterExecuteResult, CommandTriggerOptions } from './command.types';

export const ABORTED = undefined;

/**
 * Abstract class representing a command that can be triggered with arguments of type `TArgs` and produces results of type `TResult`.
 *
 * Holds the state of the command and provides observables for the state and results.
 */
export abstract class AbstractCommand<
    TArgs,
    TResult,
    TOptions extends AbstractCommandOptions<TArgs> = AbstractCommandOptions<TArgs>,
> {
    /** Observable with the results of the handler function */
    public abstract readonly result$: Observable<TResult>;

    /** Observable emitting whenever the handler is triggered*/
    public abstract readonly triggered$: Observable<void>;

    /** Observable emitting whenever the handler source observable completes or exits with error */
    public abstract readonly completed$: Observable<void>;

    /** Observable of the current and future busy state */
    public abstract readonly busy$: Observable<boolean>;

    /** Observable emitting whenever the handler throws an error */
    public abstract readonly error$: Observable<Error>;

    /**
     * Triggers the command, returning a promise of the result, or of `ABORTED` if it was never triggered or its run was cancelled.
     * `ABORTED` is `undefined`: use `isTriggerAborted(promise)` to tell it apart from an `undefined` result.
     */
    public abstract triggerAsync: (
        args: TArgs,
        triggerOptions?: CommandTriggerOptions
    ) => Promise<TResult | typeof ABORTED>;

    /**
     * Cancels the running run. For a cancellable command (e.g. a query), it stops the handler, ignores its late result or error,
     * and settles the promise of its `triggerAsync` call with `ABORTED`.
     */
    public abstract cancel: () => void;

    public abstract readonly busy: boolean;
    public abstract readonly error: Error | unknown | undefined;
    public abstract readonly result: TResult | undefined;

    /**
     * The arguments of the invocation that produced `result`, if the command tracks them.
     * They change together with `result`: an invocation that is still running, fails or is ignored does not change them.
     */
    public get lastInvokedWithArgs(): TArgs | undefined {
        return undefined;
    }

    public abstract readonly options: TOptions;

    public trigger(): void;
    public trigger(args: TArgs, triggerOptions?: CommandTriggerOptions): void;
    public trigger(args?: TArgs, triggerOptions?: CommandTriggerOptions): void {
        this.triggerAsync(args as TArgs, triggerOptions);
    }

    public addOnBeforeExecuteHandler(handler: (args: TArgs) => boolean | void): void {
        const innerHandler = this.options.beforeExecuteHandler;
        this.options.beforeExecuteHandler = innerHandler
            ? (...args: [TArgs]) => {
                  const result = handler(...args);
                  if (result === false) {
                      return false;
                  }
                  return innerHandler(...args);
              }
            : handler;
    }

    public addOnAfterExecuteHandler(handler: (params: CommandAfterExecuteResult<TArgs>) => void): void {
        const innerHandler = this.options.afterExecuteHandler;
        this.options.afterExecuteHandler = innerHandler
            ? (...args: [CommandAfterExecuteResult<TArgs>]) => {
                  handler(...args);
                  innerHandler(...args);
              }
            : handler;
    }
}

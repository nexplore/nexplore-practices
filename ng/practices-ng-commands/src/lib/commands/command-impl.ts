import type { Injector, Signal } from '@angular/core';
import { runInInjectionContext, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import type { Unsubscribable } from 'rxjs';
import { BehaviorSubject, Observable, Subject } from 'rxjs';
import { ABORTED, AbstractCommand } from './abstract-command';
import type { CommandWithSignalsAndStatus } from './command-internal.types';
import type {
    CommandAsyncHandlerArg,
    CommandAsyncHandlerFn,
    CommandOptions,
    CommandTriggerOptions,
} from './command.types';

export class CommandImpl<TArgs, TResult, TOptions extends CommandOptions<TArgs> = CommandOptions<TArgs>>
    extends AbstractCommand<TArgs, TResult, TOptions>
    implements CommandWithSignalsAndStatus<TArgs, TResult>
{
    private readonly _resultSubject = new Subject<TResult>();
    private readonly _busySubject = new BehaviorSubject(false);
    private readonly _errorSubject = new Subject<Error>();
    private readonly _completedSubject = new Subject<void>();
    private readonly _triggeredSubject = new Subject<void>();
    private readonly _triggeringSubject = new BehaviorSubject<WaitingTrigger<TArgs> | null>(null);

    private _subscription?: Unsubscribable;
    private _latestResult?: TResult;
    private _lastInvokedWithArgs?: TArgs;
    private _latestError?: Error | unknown;
    private _busySignal?: Signal<boolean>;
    private _resultSignal?: Signal<TResult | undefined>;
    private _errorSignal?: Signal<Error | undefined>;
    private _abortController?: AbortController;
    private _runningRun?: CommandRun;
    /** Counts the emissions of `completed$`, to tell whether a subscriber reported a completion meanwhile. */
    private _completions = 0;
    /** Counts the started runs, so a run can tell whether a later run started. */
    private _startedRuns = 0;

    /** Observable with the results of the handler function */
    public readonly result$ = this._resultSubject.asObservable();

    /** Observable emitting whenever the handler is triggered*/
    public readonly triggered$ = this._triggeredSubject.asObservable();

    /** Observable emitting whenever the handler source observable completes or exits with error */
    public readonly completed$ = this._completedSubject.asObservable();

    /** Observable of the current and future busy state */
    public readonly busy$ = this._busySubject.asObservable();

    /** Observable emitting whenever the handler throws an error */
    public readonly error$ = this._errorSubject.asObservable();

    public get result(): TResult | undefined {
        return this._latestResult;
    }

    /** The arguments of the invocation that produced `result`. */
    public override get lastInvokedWithArgs(): TArgs | undefined {
        return this._lastInvokedWithArgs;
    }

    public get busy(): boolean {
        return this._busySubject.value;
    }

    public get error(): unknown | Error | undefined {
        return this._latestError;
    }

    public get busySignal(): Signal<boolean> {
        if (!this._busySignal) {
            this._busySignal = untracked(() =>
                runInInjectionContext(this.injector, () => toSignal(this.busy$, { initialValue: this.busy }))
            );
        }
        return this._busySignal;
    }

    public get resultSignal(): Signal<TResult | undefined> {
        if (!this._resultSignal) {
            this._resultSignal = untracked(() =>
                runInInjectionContext(this.injector, () =>
                    toSignal<TResult | undefined, TResult | undefined>(this.result$, {
                        initialValue: this._latestResult,
                    })
                )
            );
        }
        return this._resultSignal;
    }

    public get errorSignal(): Signal<Error | undefined> {
        if (!this._errorSignal) {
            this._errorSignal = untracked(() =>
                runInInjectionContext(this.injector, () =>
                    toSignal(this.error$, { initialValue: this._latestError as Error })
                )
            );
        }
        return this._errorSignal;
    }

    constructor(
        public readonly injector: Injector,
        private _handler: CommandAsyncHandlerArg<TArgs, TResult>,
        // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- all options are optional, but TS cannot type an empty object as the type parameter TOptions
        public readonly options: TOptions = {} as TOptions
    ) {
        super();
    }

    public readonly triggerAsync = (
        args: TArgs,
        triggerOptions?: CommandTriggerOptions
    ): Promise<TResult | typeof ABORTED> => {
        const run: CommandRun = { cancelled: false };
        const promise = this._triggerAndSettlePromise(args, triggerOptions, run);
        runsByTrigger.set(promise, run);
        return promise;
    };

    /**
     * Runs the trigger and settles `run.promise` like it. The returned promise gets no handler here,
     * so the error of a run that nobody awaits (e.g. `trigger()`) still reaches the global error handler as an unhandled rejection.
     */
    private async _triggerAndSettlePromise(
        args: TArgs,
        triggerOptions: CommandTriggerOptions | undefined,
        run: CommandRun
    ): Promise<TResult | typeof ABORTED> {
        let settlePromise: { resolve: (value: unknown) => void; reject: (err: unknown) => void } | undefined;
        // Created first, so a trigger that joins the run (`onlyWhenParamsChanged`) finds it while the run still starts.
        run.promise = new Promise((resolve, reject) => (settlePromise = { resolve, reject }));
        run.promise.catch(() => undefined);
        try {
            const result = await this._triggerAsync(args, triggerOptions, run);
            settlePromise?.resolve(result);
            return result;
        } catch (err) {
            settlePromise?.reject(err);
            throw err;
        }
    }

    private readonly _triggerAsync = async (
        args: TArgs,
        triggerOptions: CommandTriggerOptions | undefined,
        run: CommandRun
    ): Promise<TResult | typeof ABORTED> => {
        const abortSignal = triggerOptions?.abortSignal;
        if (abortSignal?.aborted) {
            // Checked before the concurrency handling, so it doesn't cancel or replace other triggers.
            run.cancelled = true;
            return ABORTED;
        }

        if (this.busy) {
            if (this.options?.concurrentTriggerBehavior?.onlyWhenParamsChanged) {
                const waitingTrigger = this._triggeringSubject.value;
                if (this.options.concurrentTriggerBehavior.type === 'waitForRunning') {
                    // A trigger that waits to run with the same arguments makes this one unnecessary.
                    // A trigger with the arguments of the running run still runs once that one completes.
                    if (waitingTrigger && waitingTrigger.args === args) {
                        run.cancelled = true;
                        return this.result;
                    }
                } else if (this._runningRun?.promise && this._runningRun.args === args) {
                    // The running run has the same arguments: its result is the result of this trigger.
                    const joined = this._runningRun;
                    const outcome = await settledUnlessAborted(this._runningRun.promise, abortSignal);
                    if (!('value' in outcome)) {
                        run.cancelled = true;
                        return ABORTED;
                    }
                    run.cancelled = joined.cancelled;
                    return outcome.value as TResult | typeof ABORTED;
                }
            }

            const getNotTriggeredValue = (): TResult | typeof ABORTED => {
                run.cancelled = true;
                if (triggerOptions?.whenNotTriggeredBehavior === 'throw-error') {
                    throw new Error('Command was aborted because it was already running');
                } else if (triggerOptions?.whenNotTriggeredBehavior === 'return-last-result') {
                    return this.result;
                } else {
                    return ABORTED;
                }
            };

            switch (this.options?.concurrentTriggerBehavior?.type) {
                case 'waitForRunning': {
                    const triggerInstance: WaitingTrigger<TArgs> = {
                        args,
                        replaced: this._triggeringSubject.value ?? undefined,
                    };
                    this._triggeringSubject.next(triggerInstance);
                    // Waits again while a run started in the meantime, e.g. by a trigger from an `afterExecuteHandler`.
                    do {
                        if (await this._waitForCompletionUnlessAborted(abortSignal)) {
                            triggerInstance.gone = true;
                            // Gives the place back to the latest trigger it replaced that still waits, so that one still runs.
                            if (this._triggeringSubject.value === triggerInstance) {
                                let replaced = triggerInstance.replaced;
                                while (replaced?.gone) {
                                    replaced = replaced.replaced;
                                }
                                this._triggeringSubject.next(replaced ?? null);
                            }
                            run.cancelled = true;
                            return ABORTED;
                        }
                        if (this._triggeringSubject.value !== triggerInstance) {
                            triggerInstance.gone = true;
                            return getNotTriggeredValue();
                        }
                    } while (this.busy);
                    // It runs now, so no trigger waits anymore.
                    triggerInstance.gone = true;
                    this._triggeringSubject.next(null);
                    break;
                }
                case 'cancelRunning':
                    this.cancel();
                    break;
                case 'ignore':
                default:
                    return getNotTriggeredValue();
            }
        }

        if (abortSignal?.aborted) {
            // Aborted while waiting for a running run (`waitForRunning`): the run counts as cancelled.
            run.cancelled = true;
            return ABORTED;
        }

        // `cancel()` stops the handler, so a stopped run would never settle by itself.
        const stopped = new Promise<TResult | typeof ABORTED>((resolve) => {
            run.settle = resolve as (value: unknown) => void;
        });
        run.args = args;
        run.number = ++this._startedRuns;
        this._runningRun = run;

        // The abort signal cancels this run only, not a later one.
        const cancelOnAbort = (): void => {
            if (this._runningRun === run) {
                this.cancel();
            }
        };
        abortSignal?.addEventListener('abort', cancelOnAbort);

        try {
            return await this._execute(args, run, stopped);
        } finally {
            abortSignal?.removeEventListener('abort', cancelOnAbort);
            if (this._runningRun === run) {
                this._runningRun = undefined;
            }
        }
    };

    private async _execute(
        args: TArgs,
        run: CommandRun,
        stopped: Promise<TResult | typeof ABORTED>
    ): Promise<TResult | typeof ABORTED> {
        this._abortController = new AbortController();

        let handlerFn: CommandAsyncHandlerFn<TArgs, TResult>;
        if (this._handler instanceof Observable) {
            const handlerObs = this._handler;
            // In case the provoded handler is actually an observable, create a function that subscribes to this observable
            handlerFn = () => handlerObs;
        } else {
            handlerFn = this._handler;
        }

        const options = this.options;
        let errorReported = false;
        try {
            this._latestError = undefined;
            this._triggeredSubject.next();

            if (options?.beforeExecuteHandler && options?.beforeExecuteHandler(args) === false) {
                run.cancelled = true;
                return ABORTED;
            }

            this._busySubject.next(true);

            // Execute the handler function and check the result type
            const res = handlerFn(args, this._abortController.signal);

            if (res instanceof Promise) {
                // If promise, await it. A cancelled run emits neither its late result nor its error (e.g. an `AbortError`).
                const result = await Promise.race([res, stopped]);
                if (run.cancelled) {
                    return ABORTED;
                }
                const completionReported = this._emitFinalResult(run, args, result as TResult);
                this._onComplete(options, args, result, undefined, completionReported, run.cancelled);
                return result;
            } else if (res instanceof Observable) {
                // if we have an observable, subscribe to it. A stopped run ignores what the observable still delivers,
                // e.g. when it emits synchronously and `cancel()` runs before `_subscription` is assigned.
                const completed = new Promise<TResult | undefined>((resolve, reject) => {
                    const subscription = res.subscribe({
                        next: (res) => {
                            if (run.stopped || this._isSuperseded(run)) {
                                return;
                            }
                            // Recorded first: a run that delivered a result settles with it when it is stopped.
                            run.emitted = { value: res };
                            this._latestResult = res;
                            this._lastInvokedWithArgs = args;
                            this._resultSubject.next(res);
                        },
                        error: (error: unknown) => {
                            if (run.stopped) {
                                return;
                            }
                            if (isCommandRunCancelledError(error)) {
                                // Ends the run as cancelled in the `catch` below.
                                reject(error);
                                return;
                            }
                            // Reported right away, and not again by the `catch` below.
                            errorReported = true;
                            this._reportError(run, options, args, error);
                            reject(error);
                        },
                        complete: () => {
                            if (run.stopped) {
                                return;
                            }
                            const completionReported = this._endRun(run, () => {
                                if (this._isSuperseded(run)) {
                                    run.cancelled = true;
                                }
                            });
                            // A replaced run ends with what it delivered itself, not with the result of the later run.
                            const result = run.cancelled ? (run.emitted?.value as TResult) : this._latestResult;
                            this._onComplete(options, args, result, undefined, completionReported, run.cancelled);
                            resolve(result);
                        },
                    });
                    // An observable that delivers synchronously can end or stop the run before `subscribe` returns.
                    if (this._runningRun === run) {
                        this._subscription = subscription;
                    } else if (run.stopped) {
                        subscription.unsubscribe();
                    }
                });

                return await Promise.race([completed, stopped]);
            } else {
                // If the result was not an observable, directly complete with result.
                // A handler that cancelled its own run (e.g. via a `busy$` subscriber) already ended it.
                if (run.stopped) {
                    return ABORTED;
                }
                const completionReported = this._emitFinalResult(run, args, res);
                this._onComplete(options, args, res, undefined, completionReported, run.cancelled);
                return res;
            }
        } catch (err) {
            // Checked first: a replaced run that failed is marked cancelled when its error is reported, and still rejects.
            if (errorReported) {
                throw err;
            }
            if (run.cancelled || run.stopped || isCommandRunCancelledError(err)) {
                return this._endCancelledRun(run);
            }
            this._reportError(run, options, args, err);
            throw err;
        }
    }

    /**
     * Ends the run. A subscriber that cancels the command afterwards no longer stops this run.
     *
     * @returns `true` if the end of the run must not be reported (`busy` false, `completed$`): a newer run is running,
     * or `cancel()` already reported it.
     */
    private _finishRun(run: CommandRun): boolean {
        if (this._runningRun === run) {
            this._runningRun = undefined;
            this._subscription = undefined;
        }
        return this._runningRun !== undefined || !!run.completionReported;
    }

    /**
     * Ends the run: `emit` reports its result or error, then `busy` becomes false.
     * The run is finished before, so a subscriber that cancels the command or triggers it again (`cancelRunning`)
     * does not mark it cancelled, and its new run stays busy.
     *
     * @returns `true` if the completion must not be reported (`completed$`): a newer run is running, or `cancel()` reported it.
     */
    private _endRun(run: CommandRun, emit: () => void): boolean {
        const reportedBefore = this._finishRun(run);
        const completions = this._completions;
        emit();
        if (reportedBefore || this._runningRun !== undefined || this._completions !== completions) {
            return true;
        }
        this._busySubject.next(false);
        // A `busy$` subscriber may have started a new run. Its end reports the completion.
        return this._runningRun !== undefined || this._completions !== completions;
    }

    private _emitFinalResult(run: CommandRun, args: TArgs, result: TResult): boolean {
        return this._endRun(run, () => {
            // A run that ends after a later run started (a command that is not cancellable) does not replace its result,
            // and counts as cancelled, so its caller can tell its result is outdated (`isTriggerAborted`).
            if (this._isSuperseded(run)) {
                run.cancelled = true;
                return;
            }
            this._latestResult = result;
            this._lastInvokedWithArgs = args;
            this._resultSubject.next(result);
        });
    }

    /** Reports the error that ends the run. A run that a later run replaced reports neither the error nor the end of the busy state. */
    private _reportError(run: CommandRun, options: CommandOptions<TArgs> | undefined, args: TArgs, error: unknown) {
        const completionReported = this._endRun(run, () => {
            if (this._isSuperseded(run)) {
                run.cancelled = true;
                return;
            }
            this._latestError = error;
            this._errorSubject.next(error as Error);
        });
        this._onComplete(options, args, undefined, error, completionReported, run.cancelled);
    }

    /** Waits for the running run to complete. Resolves `true` when the abort signal aborts first. */
    private _waitForCompletionUnlessAborted(abortSignal: AbortSignal | undefined): Promise<boolean> {
        return new Promise<boolean>((resolve) => {
            const onAbort = () => {
                subscription.unsubscribe();
                resolve(true);
            };
            const subscription = this.completed$.subscribe(() => {
                subscription.unsubscribe();
                abortSignal?.removeEventListener('abort', onAbort);
                resolve(false);
            });
            abortSignal?.addEventListener('abort', onAbort, { once: true });
        });
    }

    /** Whether a later run started after the run. */
    private _isSuperseded(run: CommandRun): boolean {
        return run.number !== undefined && run.number < this._startedRuns;
    }

    /** Ends a run whose handler reported that an inner command run was cancelled, as if the run itself was cancelled. */
    private _endCancelledRun(run: CommandRun): typeof ABORTED {
        if (!run.cancelled && this._runningRun === run) {
            this.cancel();
        }
        if (!run.stopped && run.number !== undefined) {
            // `cancel()` could not stop it (the command is not cancellable), so the run ends here.
            this._onComplete(this.options, run.args as TArgs, undefined, undefined, true, true);
        }
        // Also when the command is not cancellable, so callers of `isTriggerAborted` see it.
        run.cancelled = true;
        return ABORTED;
    }

    public cancel = () => {
        if (this._subscription || this.busy) {
            let stoppedRun: CommandRun | undefined;
            if (this.options.isCancellable) {
                // Marks the run as stopped first, so an error the handler throws on abort is not reported.
                // A run that already delivered a result (observable handler) settles with it, others count as cancelled.
                const run = this._runningRun;
                stoppedRun = run;
                if (run) {
                    run.stopped = true;
                    if (run.emitted) {
                        run.settle?.(run.emitted.value);
                    } else {
                        run.cancelled = true;
                        run.settle?.(ABORTED);
                    }
                    this._runningRun = undefined;
                }
                this._subscription?.unsubscribe();
                this._abortController?.abort();
            } else if (this._runningRun) {
                // The run goes on, but its end is reported now.
                this._runningRun.completionReported = true;
            }
            this._subscription = undefined;
            this._busySubject.next(false);
            this._reportCompletion();
            if (stoppedRun) {
                // The stopped run doesn't complete by itself, so it ends here (e.g. for the cleanup of the status hub).
                this._onComplete(
                    this.options,
                    stoppedRun.args as TArgs,
                    stoppedRun.emitted?.value,
                    undefined,
                    true,
                    true
                );
            }
            return true;
        } else {
            return false;
        }
    };

    private _onComplete(
        options: CommandOptions<TArgs> | undefined,
        args: TArgs,
        result: unknown | undefined,
        error: unknown | undefined,
        completionReported = false,
        cancelled = false
    ) {
        if (!completionReported) {
            this._reportCompletion();
        }
        if (options?.afterExecuteHandler) {
            try {
                options.afterExecuteHandler(cancelled ? { args, result, error, cancelled } : { args, result, error });
            } catch (err) {
                this._errorSubject.next(err as Error);
                return false;
            }
        }

        return true;
    }

    private _reportCompletion() {
        this._completions++;
        this._completedSubject.next();
    }
}

/** A trigger that waits for the running run (`waitForRunning`). */
type WaitingTrigger<TArgs> = {
    args: TArgs;
    /** The waiting trigger it replaced, which runs instead if this one is aborted. */
    replaced?: WaitingTrigger<TArgs>;
    /** Set when it no longer waits (aborted, replaced, or running). */
    gone?: boolean;
};

/** A run of a command, started by `triggerAsync`. */
type CommandRun = {
    /**
     * Set when the run was cancelled before it delivered a result, or never started (e.g. the command was busy).
     * Its `triggerAsync` call settles with `ABORTED`, or with the latest result (`whenNotTriggeredBehavior`).
     * Also set when a later run replaced it (a command that is not cancellable): it then settles with its own outdated result, or rejects with its error.
     */
    cancelled: boolean;
    /** Set when `cancel()` stopped the run. */
    stopped?: boolean;
    /** The arguments of the run, once it started. */
    args?: unknown;
    /** Settles like the promise of its `triggerAsync` call. Set before the run starts. */
    promise?: Promise<unknown>;
    /** The number of the run among the started runs of the command. */
    number?: number;
    /** Set when `cancel()` reported the end of a run it can't stop (the command is not cancellable). */
    completionReported?: boolean;
    /** The latest result an observable handler delivered. */
    emitted?: { value: unknown };
    /** Settles the promise of `triggerAsync` of a stopped run. */
    settle?: (value: unknown) => void;
};

const runsByTrigger = new WeakMap<Promise<unknown>, CommandRun>();

/**
 * Whether the promise of `triggerAsync` settled without a result of its own run:
 * the run was cancelled (`cancel()`, abort signal) or never started (e.g. the command was busy, or `beforeExecuteHandler` returned `false`).
 *
 * The promise then settles with `ABORTED`, which can't be told apart from an `undefined` result,
 * or with the latest result of the command (`whenNotTriggeredBehavior: 'return-last-result'`).
 *
 * Also `true` for a run that a later run replaced while it was running (a command that is not cancellable).
 * Its promise settles with its own result, which the command did not take over as its result, or rejects with its error
 * (which `error$` did not report).
 *
 * @param trigger The promise returned by `triggerAsync`. Any other promise counts as not aborted.
 */
export function isTriggerAborted(trigger: Promise<unknown>): boolean {
    return runsByTrigger.get(trigger)?.cancelled ?? false;
}

/**
 * Thrown by internal handlers that run another command when that run was cancelled.
 * `CommandImpl` then ends its own run as cancelled instead of reporting an error. Internal, not exported by the package.
 */
export class CommandRunCancelledError extends Error {
    constructor() {
        super('The run of the inner command was cancelled');
        this.name = 'CommandRunCancelledError';
    }
}

function isCommandRunCancelledError(err: unknown): boolean {
    return err instanceof CommandRunCancelledError;
}

/** Resolves with the result of a `triggerAsync` call, or rejects with `CommandRunCancelledError` when its run was cancelled or never started. */
export function resultOrThrowIfCancelled<T>(trigger: Promise<T>): Promise<T> {
    return trigger.then((result) => {
        if (isTriggerAborted(trigger)) {
            throw new CommandRunCancelledError();
        }
        return result;
    });
}

/** Waits for the promise, unless the abort signal aborts first. */
function settledUnlessAborted<T>(
    promise: Promise<T>,
    abortSignal: AbortSignal | undefined
): Promise<{ aborted: true } | { aborted: false; value: T }> {
    const settled = promise.then((value) => ({ aborted: false as const, value }));
    if (!abortSignal) {
        return settled;
    }
    return new Promise((resolve, reject) => {
        const onAbort = () => resolve({ aborted: true });
        abortSignal.addEventListener('abort', onAbort, { once: true });
        settled.then(resolve, reject).finally(() => abortSignal.removeEventListener('abort', onAbort));
    });
}

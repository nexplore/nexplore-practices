import type { Observable } from 'rxjs';
import type { LegacyCommandOptions, LegacyCommandTriggerOptions } from './command.types';

/**
 * @deprecated
 *
 * Use `AbstractCommand` instead from `@nexplore/practices-ng-commands`
 */
export abstract class LegacyCommandBase<TArgs, TResult> {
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

    /** Observable of the current and future canExecute state that was provided  */
    public abstract readonly canExecute$: Observable<boolean>;

    public abstract trigger: (args?: TArgs, overrideOptions?: LegacyCommandTriggerOptions<TArgs>) => boolean;

    public abstract cancel: () => void;

    public abstract readonly busy: boolean;

    public abstract readonly canExecute: boolean;

    public abstract readonly options?: LegacyCommandOptions<TArgs>;
}

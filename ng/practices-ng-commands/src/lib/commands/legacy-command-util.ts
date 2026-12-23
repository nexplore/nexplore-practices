import type { Observable } from 'rxjs';
import { Subscription, takeUntil } from 'rxjs';

type LegacyCommandLike<TArgs, TResult> = {
    trigger: (args: TArgs) => boolean;
    error$: Observable<unknown>;
    result$: Observable<TResult>;
    completed$: Observable<unknown>;
    triggerAsync?: (args: TArgs) => Promise<TResult | null>;
};
export function triggerLegacyCommandAsync<TArgs, TResult>(
    command: LegacyCommandLike<TArgs, TResult>,
    args: TArgs,
    abortSignal?: AbortSignal
): Promise<TResult | null> {
    if ('triggerAsync' in command && command.triggerAsync) {
        return command.triggerAsync(args);
    }
    return new Promise((resolve, reject) => {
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

        if (abortSignal) {
            abortSignal.onabort = () => {
                subscription.unsubscribe();
                resolve(null);
            };
        }

        const wasTriggered = command.trigger(args);

        if (!wasTriggered) {
            subscription.unsubscribe();
            resolve(null);
        }
    });
}

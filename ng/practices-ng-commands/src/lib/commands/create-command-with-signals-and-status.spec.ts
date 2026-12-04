/* eslint-disable */
import { effect } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, jest } from '@jest/globals';
import { StatusEvent, StatusHubService } from '@nexplore/practices-ng-status';
import { distinctUntilChanged, Observable, of, Subject, Subscription, throwError, timer } from 'rxjs';
import { finalize, map } from 'rxjs/operators';
import { CommandRunCancelledError, isTriggerAborted } from './command-impl';
import { createCommandWithSignalsAndStatus } from './create-command-with-signals-and-status-util';

function expectToBeCalledBefore(fn0: jest.Mock, fn1: jest.Mock) {
    expect(fn0).toHaveBeenCalled();
    expect(fn1).toHaveBeenCalled();
    const calls0 = fn0.mock.invocationCallOrder;
    const calls1 = fn1.mock.invocationCallOrder;
    expect(calls0).toBeDefined();
    expect(calls1).toBeDefined();
    expect(calls0[0]).toBeLessThan(calls1[0]);
}

describe('createCommandWithSignalsAndStatus', () => {
    beforeEach(() => {
        jest.useFakeTimers();
    });

    it('should run handler', () => {
        TestBed.runInInjectionContext(() => {
            const handler = jest.fn<() => void>();
            const cmd = createCommandWithSignalsAndStatus<void, void>(handler);
            cmd.trigger();
            expect(handler).toHaveBeenCalled();
        });
    });

    it('should receive result from triggerAsync with promise resolve', async () => {
        await TestBed.runInInjectionContext(async () => {
            const handler = jest.fn<() => Promise<number>>(() => Promise.resolve(42));
            const cmd = createCommandWithSignalsAndStatus(handler);
            const result = await cmd.triggerAsync();
            expect(result).toBe(42);
        });
    });

    it('should receive result from triggerAsync with sync result', async () => {
        await TestBed.runInInjectionContext(async () => {
            const handler = jest.fn<() => number>(() => 42);
            const cmd = createCommandWithSignalsAndStatus(handler);
            const result = await cmd.triggerAsync();
            expect(result).toBe(42);
        });
    });

    it('should receive result from triggerAsync with observable timer', async () => {
        await TestBed.runInInjectionContext(async () => {
            jest.useRealTimers();
            const handler = jest.fn<() => Observable<number>>(() => timer(1).pipe(map(() => 42)));
            const cmd = createCommandWithSignalsAndStatus(handler);
            const result = await cmd.triggerAsync();
            expect(result).toBe(42);
        });
    });

    it('should receive result from triggerAsync with fake async method', async () => {
        await TestBed.runInInjectionContext(async () => {
            const handler = async () => 42;
            const cmd = createCommandWithSignalsAndStatus(handler);
            const result = await cmd.triggerAsync();
            expect(result).toBe(42);
        });
    });

    it('should not run async handler while command is still executing', () => {
        TestBed.runInInjectionContext(() => {
            const subject = new Subject<void>();
            const handler = jest.fn(() => subject);
            const cmd = createCommandWithSignalsAndStatus<void, void>(handler);
            cmd.trigger();
            cmd.trigger();
            subject.complete();
            expect(handler).toHaveBeenCalledTimes(1);
        });
    });

    it('should run async handler again after command has completed', () => {
        TestBed.runInInjectionContext(() => {
            const subject = new Subject<void>();
            const handler = jest.fn(() => subject);
            const cmd = createCommandWithSignalsAndStatus<void, void>(handler);
            cmd.trigger();
            subject.complete();
            cmd.trigger();
            expect(handler).toHaveBeenCalledTimes(2);
        });
    });

    it('should queue triggerAsync calls when concurrentTriggerBehavior is waitForRunning', async () => {
        await TestBed.runInInjectionContext(async () => {
            const firstSubject = new Subject<void>();
            const secondSubject = new Subject<void>();
            const handler = jest.fn<() => Observable<void>>();
            handler.mockImplementationOnce(() => firstSubject);
            handler.mockImplementationOnce(() => secondSubject);

            const cmd = createCommandWithSignalsAndStatus<void, void>(handler, {
                concurrentTriggerBehavior: { type: 'waitForRunning' },
            });

            const first = cmd.triggerAsync();
            const secondSettled = jest.fn();
            const second = cmd.triggerAsync().finally(secondSettled);

            const observations = {
                handlerCallsAfterFirst: 0,
                secondSettledAfterFirst: 0,
                handlerCallsFinal: 0,
                secondSettledFinal: 0,
            };

            firstSubject.complete();
            await first;
            observations.handlerCallsAfterFirst = handler.mock.calls.length;
            observations.secondSettledAfterFirst = secondSettled.mock.calls.length;

            secondSubject.complete();
            await second;
            observations.handlerCallsFinal = handler.mock.calls.length;
            observations.secondSettledFinal = secondSettled.mock.calls.length;

            expect(observations).toEqual({
                handlerCallsAfterFirst: 2,
                secondSettledAfterFirst: 0,
                handlerCallsFinal: 2,
                secondSettledFinal: 1,
            });
        });
    });

    it('should return last result after queued execution when waiting for running command', async () => {
        await TestBed.runInInjectionContext(async () => {
            const firstSubject = new Subject<number>();
            const secondSubject = new Subject<number>();
            const subjects = [firstSubject, secondSubject];
            const handler = jest.fn<() => Observable<number>>(() => {
                const nextSubject = subjects.shift();
                if (!nextSubject) {
                    throw new Error('unexpected call');
                }
                return nextSubject;
            });

            const cmd = createCommandWithSignalsAndStatus<void, number>(handler, {
                concurrentTriggerBehavior: { type: 'waitForRunning' },
            });

            const first = cmd.triggerAsync();
            let secondResolved = false;
            const second = cmd
                .triggerAsync(undefined, { whenNotTriggeredBehavior: 'return-last-result' })
                .then((value) => {
                    secondResolved = true;
                    return value;
                });

            const observations = {
                handlerCallsBeforeSecondCompletion: 0,
                secondResolvedBeforeSecondCompletion: false,
                finalResult: 0,
                handlerCallsFinal: 0,
            };

            firstSubject.next(1);
            firstSubject.complete();
            await first;

            observations.handlerCallsBeforeSecondCompletion = handler.mock.calls.length;
            observations.secondResolvedBeforeSecondCompletion = secondResolved;

            secondSubject.next(2);
            secondSubject.complete();
            observations.finalResult = await second;
            observations.handlerCallsFinal = handler.mock.calls.length;

            expect(observations).toEqual({
                handlerCallsBeforeSecondCompletion: 2,
                secondResolvedBeforeSecondCompletion: false,
                finalResult: 2,
                handlerCallsFinal: 2,
            });
        });
    });

    it('should cancel running execution when concurrentTriggerBehavior is cancelRunning', () => {
        TestBed.runInInjectionContext(() => {
            let cancelCount = 0;
            const handler = jest.fn(() => new Observable<void>(() => () => cancelCount++));
            const cmd = createCommandWithSignalsAndStatus<void, void>(handler, {
                isCancellable: true,
                concurrentTriggerBehavior: { type: 'cancelRunning' },
            });

            cmd.trigger();
            cmd.trigger();

            expect({ cancelCount, handlerCalls: handler.mock.calls.length }).toEqual({
                cancelCount: 1,
                handlerCalls: 2,
            });
        });
    });

    it('should return last result when whenNotTriggeredBehavior is return-last-result', async () => {
        await TestBed.runInInjectionContext(async () => {
            const runningSubject = new Subject<number>();
            const handler = jest.fn<() => number | Observable<number>>(() => {
                throw new Error('unexpected call');
            });
            handler.mockImplementationOnce(() => 7);
            handler.mockImplementationOnce(() => runningSubject);

            const cmd = createCommandWithSignalsAndStatus<void, number>(handler);

            await cmd.triggerAsync();
            const pending = cmd.triggerAsync();
            const result = await cmd.triggerAsync(undefined, { whenNotTriggeredBehavior: 'return-last-result' });

            runningSubject.complete();
            await pending;

            expect(result).toBe(7);
        });
    });

    it('should throw when whenNotTriggeredBehavior is throw-error', async () => {
        await TestBed.runInInjectionContext(async () => {
            const runningSubject = new Subject<void>();
            const handler = jest.fn<() => Observable<void>>(() => {
                throw new Error('unexpected call');
            });
            handler.mockImplementationOnce(() => runningSubject);

            const cmd = createCommandWithSignalsAndStatus<void, void>(handler);

            const pending = cmd.triggerAsync();

            await expect(cmd.triggerAsync(undefined, { whenNotTriggeredBehavior: 'throw-error' })).rejects.toThrow(
                'Command was aborted because it was already running'
            );

            runningSubject.complete();
            await pending;
        });
    });

    it('should ignore identical queued args when onlyWhenParamsChanged is set', async () => {
        await TestBed.runInInjectionContext(async () => {
            const firstSubject = new Subject<void>();
            const secondSubject = new Subject<void>();
            const handler = jest.fn<(args: string) => Observable<void>>(() => {
                throw new Error('unexpected call');
            });
            handler.mockImplementationOnce(() => firstSubject);
            handler.mockImplementationOnce(() => secondSubject);

            const cmd = createCommandWithSignalsAndStatus<string, void>(handler, {
                concurrentTriggerBehavior: { type: 'waitForRunning', onlyWhenParamsChanged: true },
            });

            const first = cmd.triggerAsync('a');
            const second = cmd.triggerAsync('a');
            const result = await cmd.triggerAsync('a');

            firstSubject.complete();
            await first;
            secondSubject.complete();
            await second;

            expect({ result, handlerCalls: handler.mock.calls.length }).toEqual({ result: undefined, handlerCalls: 2 });
        });
    });

    it('should run beforeExecuteHandler before handler', () => {
        TestBed.runInInjectionContext(() => {
            const beforeExecuteHandler = jest.fn<() => void>();
            const handler = jest.fn<() => void>();
            const cmd = createCommandWithSignalsAndStatus<void, void>(handler, { beforeExecuteHandler });
            cmd.trigger();
            expectToBeCalledBefore(beforeExecuteHandler, handler);
        });
    });

    it('should run afterExecuteHandler after handler', () => {
        TestBed.runInInjectionContext(() => {
            const afterExecuteHandler = jest.fn<() => void>();
            const handler = jest.fn<() => void>();
            const cmd = createCommandWithSignalsAndStatus<void, void>(handler, { afterExecuteHandler });
            cmd.trigger();
            expectToBeCalledBefore(handler, afterExecuteHandler);
        });
    });

    it('should run afterExecuteHandler even if handler throws', () => {
        TestBed.runInInjectionContext(() => {
            const afterExecuteHandler = jest.fn<() => void>();
            const handler = () => {
                throw new Error();
            };
            const cmd = createCommandWithSignalsAndStatus<void, void>(handler, { afterExecuteHandler });
            cmd.trigger();
            expect(afterExecuteHandler).toHaveBeenCalled();
        });
    });

    it('should run afterExecuteHandler even if beforeExecuteHandler throws', () => {
        TestBed.runInInjectionContext(() => {
            const afterExecuteHandler = jest.fn<() => void>();
            const beforeExecuteHandler = () => {
                throw new Error();
            };
            const cmd = createCommandWithSignalsAndStatus<void, void>(() => {}, {
                afterExecuteHandler,
                beforeExecuteHandler,
            });
            cmd.trigger();
            expect(afterExecuteHandler).toHaveBeenCalled();
        });
    });

    it('should return stream of busy$', () => {
        TestBed.runInInjectionContext(() => {
            const subject = new Subject<void>();
            const cmd = createCommandWithSignalsAndStatus<void, void>(() => subject);
            const isExecutingValues: boolean[] = [];
            cmd.busy$.subscribe((value) => isExecutingValues.push(value));
            cmd.trigger();
            subject.complete();
            cmd.trigger();
            expect(isExecutingValues).toEqual([false, true, false, true, false]);
        });
    });

    it('should return stream of busy$ even if handler throws', () => {
        TestBed.runInInjectionContext(() => {
            const cmd = createCommandWithSignalsAndStatus<void, void>(() => {
                throw new Error();
            });
            const isExecutingValues: boolean[] = [];
            cmd.busy$.subscribe((value) => isExecutingValues.push(value));
            cmd.trigger();
            expect(isExecutingValues).toEqual([false, true, false]);
        });
    });

    it('should return stream of completed$', () => {
        TestBed.runInInjectionContext(() => {
            const subject = new Subject<void>();
            const cmd = createCommandWithSignalsAndStatus<void, void>(() => subject);
            const isCompletedValues: boolean[] = [];
            cmd.completed$.subscribe((value) => isCompletedValues.push(true));
            cmd.trigger();
            subject.complete();
            expect(isCompletedValues).toEqual([true]);
        });
    });

    it('should return stream of completed$ even if handler throws', () => {
        TestBed.runInInjectionContext(() => {
            const cmd = createCommandWithSignalsAndStatus<void, void>(() => {
                throw new Error();
            });
            const isCompletedValues: boolean[] = [];
            cmd.completed$.subscribe((value) => isCompletedValues.push(true));
            cmd.trigger();
            expect(isCompletedValues).toEqual([true]);
        });
    });

    it('should return stream of error$', () => {
        TestBed.runInInjectionContext(() => {
            const subject = new Subject<void>();
            const cmd = createCommandWithSignalsAndStatus<void, void>(() => subject);
            const errorValues: Error[] = [];
            const err = new Error();
            cmd.error$.subscribe((err) => errorValues.push(err));
            cmd.trigger();
            subject.error(err);
            expect(errorValues).toEqual([err]);
        });
    });

    it('should return stream of error$ even if sync handler throws', () => {
        TestBed.runInInjectionContext(() => {
            const cmd = createCommandWithSignalsAndStatus<void, void>(() => {
                throw new Error();
            });
            const errorValues: Error[] = [];
            const err = new Error();
            cmd.error$.subscribe((err) => errorValues.push(err));
            cmd.trigger();
            expect(errorValues).toEqual([err]);
        });
    });

    it('should return stream of error$ even if beforeExecuteHandler throws', () => {
        TestBed.runInInjectionContext(() => {
            const cmd = createCommandWithSignalsAndStatus<void, void>(() => {}, {
                beforeExecuteHandler: () => {
                    throw new Error();
                },
            });
            const errorValues: Error[] = [];
            const err = new Error();
            cmd.error$.subscribe((err) => errorValues.push(err));
            cmd.trigger();
            expect(errorValues).toEqual([err]);
        });
    });

    it('should return stream of error$ even if sync afterExecuteHandler throws', () => {
        TestBed.runInInjectionContext(() => {
            const cmd = createCommandWithSignalsAndStatus<void, void>(() => {}, {
                afterExecuteHandler: () => {
                    throw new Error();
                },
            });
            const errorValues: Error[] = [];
            const err = new Error();
            cmd.error$.subscribe((err) => errorValues.push(err));
            cmd.trigger();
            expect(errorValues).toEqual([err]);
        });
    });

    it('should unsubscribe from handler returned observable when cancel() is called and isCancellable is true', () => {
        TestBed.runInInjectionContext(() => {
            const subscription = new Subscription();
            const handler = jest.fn(() => new Observable(() => subscription));
            const cmd = createCommandWithSignalsAndStatus(handler, { isCancellable: true });
            cmd.trigger();

            cmd.cancel();
            expect(subscription.closed).toBeTruthy();
        });
    });

    it('should not unsubscribe from handler returned observable when cancel() is called and isCancellable is false', () => {
        TestBed.runInInjectionContext(() => {
            const subscription = new Subscription();
            const handler = jest.fn(() => new Observable(() => subscription));
            const cmd = createCommandWithSignalsAndStatus(handler, { isCancellable: false });
            cmd.trigger();

            cmd.cancel();
            expect(subscription.closed).toBeFalsy();
        });
    });

    describe('when a cancellable run is cancelled', () => {
        async function settled<T>(promise: Promise<T>) {
            let state: { value: T } | 'pending' = 'pending';
            promise.then((value) => (state = { value }));
            for (let i = 0; i < 10; i++) {
                await Promise.resolve();
            }
            return state;
        }

        it('should settle triggerAsync of an observable handler with ABORTED', async () => {
            await TestBed.runInInjectionContext(async () => {
                const cmd = createCommandWithSignalsAndStatus(() => new Subject<number>(), { isCancellable: true });
                const result = cmd.triggerAsync();

                cmd.cancel();

                expect(await settled(result)).toEqual({ value: undefined });
                expect(cmd.busy).toBe(false);
            });
        });

        it('should settle triggerAsync of the cancelled run with ABORTED when cancelRunning triggers again', async () => {
            await TestBed.runInInjectionContext(async () => {
                const subjects: Subject<number>[] = [];
                const cmd = createCommandWithSignalsAndStatus(
                    () => {
                        const subject = new Subject<number>();
                        subjects.push(subject);
                        return subject;
                    },
                    { isCancellable: true, concurrentTriggerBehavior: { type: 'cancelRunning' } }
                );
                const first = cmd.triggerAsync();
                const second = cmd.triggerAsync();

                expect(await settled(first)).toEqual({ value: undefined });

                subjects[1].next(42);
                subjects[1].complete();
                expect(await second).toBe(42);
            });
        });

        it('should neither emit the result nor resolve with the result of a promise handler that ignores the abort signal', async () => {
            await TestBed.runInInjectionContext(async () => {
                let resolveHandler: (value: number) => void = () => undefined;
                const cmd = createCommandWithSignalsAndStatus(
                    () => new Promise<number>((resolve) => (resolveHandler = resolve)),
                    { isCancellable: true }
                );
                const results: number[] = [];
                cmd.result$.subscribe((result) => results.push(result));
                const result = cmd.triggerAsync();

                cmd.cancel();
                resolveHandler(42);

                expect(await result).toBeUndefined();
                expect(results).toEqual([]);
                expect(cmd.result).toBeUndefined();
            });
        });

        it('should not emit the AbortError of a promise handler that respects the abort signal', async () => {
            await TestBed.runInInjectionContext(async () => {
                const cmd = createCommandWithSignalsAndStatus(
                    (_: void, signal?: AbortSignal) =>
                        new Promise<number>((_resolve, reject) =>
                            signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')))
                        ),
                    { isCancellable: true }
                );
                const errors: Error[] = [];
                cmd.error$.subscribe((error) => errors.push(error));
                const result = cmd.triggerAsync();

                cmd.cancel();

                expect(await result).toBeUndefined();
                expect(errors).toEqual([]);
                expect(cmd.error).toBeUndefined();
            });
        });

        it('should not settle triggerAsync when the command is not cancellable', async () => {
            await TestBed.runInInjectionContext(async () => {
                const subject = new Subject<number>();
                const cmd = createCommandWithSignalsAndStatus(() => subject, { isCancellable: false });
                const result = cmd.triggerAsync();

                cmd.cancel();
                expect(await settled(result)).toBe('pending');

                subject.next(42);
                subject.complete();
                expect(await result).toBe(42);
            });
        });
    });

    it('should not count a run as cancelled when a result$ subscriber triggers the command again', async () => {
        await TestBed.runInInjectionContext(async () => {
            let calls = 0;
            const cmd = createCommandWithSignalsAndStatus(
                (n: number) => {
                    calls++;
                    return n === 1 ? Promise.resolve(n) : new Promise<number>(() => undefined);
                },
                { isCancellable: true, concurrentTriggerBehavior: { type: 'cancelRunning' } }
            );
            cmd.result$.subscribe((r) => r === 1 && cmd.trigger(2));

            const first = cmd.triggerAsync(1);

            expect(await first).toBe(1);
            expect(isTriggerAborted(first)).toBe(false);
            expect(calls).toBe(2);
            expect(cmd.busy).toBe(true);
        });
    });

    it('should count a run as cancelled when its abort signal aborts while it waits for the running run', async () => {
        await TestBed.runInInjectionContext(async () => {
            const subject = new Subject<number>();
            const cmd = createCommandWithSignalsAndStatus(() => subject, {
                isCancellable: true,
                concurrentTriggerBehavior: { type: 'waitForRunning' },
            });
            cmd.trigger();
            const controller = new AbortController();
            const waiting = cmd.triggerAsync(undefined, { abortSignal: controller.signal });

            controller.abort();
            subject.complete();

            expect(await waiting).toBeUndefined();
            expect(isTriggerAborted(waiting)).toBe(true);
        });
    });

    it('should settle a stopped run of an observable handler with the result it already delivered', async () => {
        await TestBed.runInInjectionContext(async () => {
            const subject = new Subject<number>();
            const cmd = createCommandWithSignalsAndStatus(() => subject, { isCancellable: true });
            const result = cmd.triggerAsync();

            subject.next(1);
            cmd.cancel();

            expect(await result).toBe(1);
            expect(isTriggerAborted(result)).toBe(false);
        });
    });

    it('should keep the new run busy and report the completion once when a result$ subscriber triggers an observable handler again', async () => {
        await TestBed.runInInjectionContext(async () => {
            const subjects: Subject<number>[] = [];
            const afterExecuteHandler = jest.fn();
            const cmd = createCommandWithSignalsAndStatus(
                () => {
                    const subject = new Subject<number>();
                    subjects.push(subject);
                    return subject;
                },
                {
                    isCancellable: true,
                    concurrentTriggerBehavior: { type: 'cancelRunning' },
                    afterExecuteHandler,
                }
            );
            let completedCount = 0;
            cmd.completed$.subscribe(() => completedCount++);
            cmd.result$.subscribe((r) => r === 1 && cmd.trigger());

            const first = cmd.triggerAsync();
            subjects[0].next(1);
            subjects[0].complete();

            expect(await first).toBe(1);
            expect(cmd.busy).toBe(true);
            expect(completedCount).toBe(1);
            // Once for the stopped first run, with the result it delivered.
            expect(afterExecuteHandler).toHaveBeenCalledTimes(1);
            expect(afterExecuteHandler).toHaveBeenCalledWith({
                args: undefined,
                result: 1,
                error: undefined,
                cancelled: true,
            });
        });
    });

    it('should report the completion once when a result$ subscriber triggers a promise handler again', async () => {
        await TestBed.runInInjectionContext(async () => {
            const cmd = createCommandWithSignalsAndStatus(
                (n: number) => (n === 1 ? Promise.resolve(n) : new Promise<number>(() => undefined)),
                { isCancellable: true, concurrentTriggerBehavior: { type: 'cancelRunning' } }
            );
            let completedCount = 0;
            cmd.completed$.subscribe(() => completedCount++);
            cmd.result$.subscribe((r) => r === 1 && cmd.trigger(2));

            await cmd.triggerAsync(1);

            expect(completedCount).toBe(1);
            expect(cmd.busy).toBe(true);
        });
    });

    it('should not cancel the running run when triggered with an abort signal that already aborted', async () => {
        await TestBed.runInInjectionContext(async () => {
            const subject = new Subject<number>();
            const cmd = createCommandWithSignalsAndStatus(() => subject, {
                isCancellable: true,
                concurrentTriggerBehavior: { type: 'cancelRunning' },
            });
            const running = cmd.triggerAsync();
            const controller = new AbortController();
            controller.abort();

            const aborted = cmd.triggerAsync(undefined, { abortSignal: controller.signal });

            expect(await aborted).toBeUndefined();
            expect(isTriggerAborted(aborted)).toBe(true);
            expect(cmd.busy).toBe(true);
            subject.next(1);
            subject.complete();
            expect(await running).toBe(1);
        });
    });

    it('should not count a finished run as cancelled when a completed$ subscriber cancels the command', async () => {
        await TestBed.runInInjectionContext(async () => {
            const subject = new Subject<number>();
            const cmd = createCommandWithSignalsAndStatus(() => subject, { isCancellable: true });
            let completedCount = 0;
            cmd.completed$.subscribe(() => {
                completedCount++;
                cmd.cancel();
            });

            const result = cmd.triggerAsync();
            subject.complete();
            await result;

            expect(isTriggerAborted(result)).toBe(false);
            expect(completedCount).toBe(1);
        });
    });

    it('should report the completion once when a result$ subscriber cancels the command', async () => {
        await TestBed.runInInjectionContext(async () => {
            const afterExecuteHandler = jest.fn();
            const cmd = createCommandWithSignalsAndStatus(() => Promise.resolve(1), {
                isCancellable: true,
                afterExecuteHandler,
            });
            let completedCount = 0;
            cmd.completed$.subscribe(() => completedCount++);
            cmd.result$.subscribe(() => cmd.cancel());

            const result = cmd.triggerAsync();

            expect(await result).toBe(1);
            expect(completedCount).toBe(1);
            expect(cmd.busy).toBe(false);
            expect(afterExecuteHandler).toHaveBeenCalledTimes(1);
        });
    });

    it('should keep the new run busy when a replaced run of a command that is not cancellable fails', async () => {
        await TestBed.runInInjectionContext(async () => {
            let rejectFirst: (err: Error) => void = () => undefined;
            const cmd = createCommandWithSignalsAndStatus(
                (n: number) =>
                    n === 1
                        ? new Promise<number>((_, reject) => (rejectFirst = reject))
                        : new Promise<number>(() => undefined),
                { isCancellable: false, concurrentTriggerBehavior: { type: 'cancelRunning' } }
            );
            let completedCount = 0;
            cmd.completed$.subscribe(() => completedCount++);

            const first = cmd.triggerAsync(1);
            cmd.trigger(2);
            rejectFirst(new Error('first failed'));
            await first.catch(() => undefined);

            expect(cmd.busy).toBe(true);
            expect(completedCount).toBe(1);
        });
    });

    it('should report the end of a run once when cancel() can not stop it', async () => {
        await TestBed.runInInjectionContext(async () => {
            let resolveRun: (n: number) => void = () => undefined;
            const cmd = createCommandWithSignalsAndStatus(() => new Promise<number>((r) => (resolveRun = r)), {
                isCancellable: false,
            });
            let completedCount = 0;
            cmd.completed$.subscribe(() => completedCount++);

            const result = cmd.triggerAsync();
            cmd.cancel();
            resolveRun(1);

            expect(await result).toBe(1);
            expect(completedCount).toBe(1);
            expect(cmd.busy).toBe(false);
        });
    });

    it('should keep a run busy that an error$ subscriber starts', async () => {
        await TestBed.runInInjectionContext(async () => {
            let calls = 0;
            const cmd = createCommandWithSignalsAndStatus(
                () => {
                    calls++;
                    return calls === 1 ? Promise.reject(new Error('failed')) : new Promise<number>(() => undefined);
                },
                { isCancellable: true, concurrentTriggerBehavior: { type: 'cancelRunning' } }
            );
            let completedCount = 0;
            cmd.completed$.subscribe(() => completedCount++);
            cmd.error$.subscribe(() => cmd.trigger());

            await cmd.triggerAsync().catch(() => undefined);

            expect(calls).toBe(2);
            expect(cmd.busy).toBe(true);
            // Reported once, by the trigger of the error$ subscriber.
            expect(completedCount).toBe(1);
        });
    });

    it('should not report a completion when an idle command with a synchronous observable handler is cancelled', async () => {
        await TestBed.runInInjectionContext(async () => {
            const cmd = createCommandWithSignalsAndStatus(() => of(1), { isCancellable: true });
            await cmd.triggerAsync();
            let completedCount = 0;
            cmd.completed$.subscribe(() => completedCount++);

            cmd.cancel();

            expect(completedCount).toBe(0);
        });
    });

    it('should call afterExecuteHandler for a run that cancel() stops', async () => {
        await TestBed.runInInjectionContext(async () => {
            const afterExecuteHandler = jest.fn();
            const cmd = createCommandWithSignalsAndStatus((n: number) => new Promise<number>(() => undefined), {
                isCancellable: true,
                afterExecuteHandler,
            });

            const result = cmd.triggerAsync(1);
            cmd.cancel();
            await result;

            expect(afterExecuteHandler).toHaveBeenCalledTimes(1);
            expect(afterExecuteHandler).toHaveBeenCalledWith({
                args: 1,
                result: undefined,
                error: undefined,
                cancelled: true,
            });
        });
    });

    it('should not replace the result of a later run with the late result of a replaced run (not cancellable)', async () => {
        await TestBed.runInInjectionContext(async () => {
            let resolveFirst: (n: number) => void = () => undefined;
            const cmd = createCommandWithSignalsAndStatus(
                (n: number) => (n === 1 ? new Promise<number>((r) => (resolveFirst = r)) : Promise.resolve(n)),
                { isCancellable: false, concurrentTriggerBehavior: { type: 'cancelRunning' } }
            );
            const results: number[] = [];
            cmd.result$.subscribe((r) => results.push(r));

            const first = cmd.triggerAsync(1);
            await cmd.triggerAsync(2);
            resolveFirst(1);
            await first;

            expect(results).toEqual([2]);
            expect(cmd.result).toBe(2);
            expect(cmd.lastInvokedWithArgs).toBe(2);
        });
    });

    it('should mark the late result of a replaced run as aborted (not cancellable)', async () => {
        await TestBed.runInInjectionContext(async () => {
            let resolveFirst: (n: number) => void = () => undefined;
            const afterExecuteHandler = jest.fn();
            const cmd = createCommandWithSignalsAndStatus(
                (n: number) => (n === 1 ? new Promise<number>((r) => (resolveFirst = r)) : Promise.resolve(n)),
                { isCancellable: false, concurrentTriggerBehavior: { type: 'cancelRunning' }, afterExecuteHandler }
            );

            const first = cmd.triggerAsync(1);
            const second = cmd.triggerAsync(2);
            await second;
            resolveFirst(1);

            expect(await first).toBe(1);
            expect(isTriggerAborted(first)).toBe(true);
            expect(isTriggerAborted(second)).toBe(false);
            expect(afterExecuteHandler).toHaveBeenLastCalledWith({
                args: 1,
                result: 1,
                error: undefined,
                cancelled: true,
            });
        });
    });

    it('should mark the late completion of a replaced observable run as aborted (not cancellable)', async () => {
        await TestBed.runInInjectionContext(async () => {
            const firstRun = new Subject<number>();
            const cmd = createCommandWithSignalsAndStatus((n: number) => (n === 1 ? firstRun : of(n)), {
                isCancellable: false,
                concurrentTriggerBehavior: { type: 'cancelRunning' },
            });

            const first = cmd.triggerAsync(1);
            await cmd.triggerAsync(2);
            firstRun.complete();
            await first;

            expect(isTriggerAborted(first)).toBe(true);
            expect(cmd.result).toBe(2);
        });
    });

    it('should end a replaced observable run with its own result (not cancellable)', async () => {
        await TestBed.runInInjectionContext(async () => {
            const firstRun = new Subject<number>();
            const afterExecuteHandler = jest.fn();
            const cmd = createCommandWithSignalsAndStatus((n: number) => (n === 1 ? firstRun : of(n)), {
                isCancellable: false,
                concurrentTriggerBehavior: { type: 'cancelRunning' },
                afterExecuteHandler,
            });

            const first = cmd.triggerAsync(1);
            firstRun.next(1);
            await cmd.triggerAsync(2);
            firstRun.complete();

            expect(await first).toBe(1);
            expect(afterExecuteHandler).toHaveBeenLastCalledWith({
                args: 1,
                result: 1,
                error: undefined,
                cancelled: true,
            });
            expect(cmd.result).toBe(2);
        });
    });

    it('should reject a replaced observable run that fails, and end it once (not cancellable)', async () => {
        await TestBed.runInInjectionContext(async () => {
            const firstRun = new Subject<number>();
            const afterExecuteHandler = jest.fn();
            const errors: unknown[] = [];
            const cmd = createCommandWithSignalsAndStatus((n: number) => (n === 1 ? firstRun : of(n)), {
                isCancellable: false,
                concurrentTriggerBehavior: { type: 'cancelRunning' },
                afterExecuteHandler,
            });
            cmd.error$.subscribe((e) => errors.push(e));

            const first = cmd.triggerAsync(1);
            await cmd.triggerAsync(2);
            afterExecuteHandler.mockClear();
            const error = new Error('first failed');
            firstRun.error(error);

            await expect(first).rejects.toBe(error);
            expect(isTriggerAborted(first)).toBe(true);
            expect(afterExecuteHandler).toHaveBeenCalledTimes(1);
            expect(afterExecuteHandler).toHaveBeenCalledWith({ args: 1, result: undefined, error, cancelled: true });
            expect(errors).toEqual([]);
        });
    });

    it('should end a run once when its synchronous handler cancels the command', async () => {
        await TestBed.runInInjectionContext(async () => {
            const afterExecuteHandler = jest.fn();
            let completedCount = 0;
            const cmd = createCommandWithSignalsAndStatus(
                () => {
                    cmd.cancel();
                    return 1;
                },
                { isCancellable: true, afterExecuteHandler }
            );
            const results: number[] = [];
            cmd.result$.subscribe((r) => results.push(r));
            cmd.completed$.subscribe(() => completedCount++);

            const result = cmd.triggerAsync();

            await result;
            expect(isTriggerAborted(result)).toBe(true);
            expect(results).toEqual([]);
            expect(completedCount).toBe(1);
            expect(afterExecuteHandler).toHaveBeenCalledTimes(1);
            expect(cmd.busy).toBe(false);
        });
    });

    it('should not report an error when an observable handler reports that an inner run was cancelled', async () => {
        await TestBed.runInInjectionContext(async () => {
            const cmd = createCommandWithSignalsAndStatus(() => throwError(() => new CommandRunCancelledError()));
            const errors: unknown[] = [];
            cmd.error$.subscribe((e) => errors.push(e));

            const result = cmd.triggerAsync();

            expect(await result).toBeUndefined();
            expect(isTriggerAborted(result)).toBe(true);
            expect(errors).toEqual([]);
            expect(cmd.busy).toBe(false);
        });
    });

    describe('with onlyWhenParamsChanged and cancelRunning', () => {
        function createCommand(handler: (n: number | undefined) => Promise<number>) {
            return createCommandWithSignalsAndStatus(handler, {
                isCancellable: true,
                concurrentTriggerBehavior: { type: 'cancelRunning', onlyWhenParamsChanged: true },
            });
        }

        it('should settle a trigger with the same arguments with the result of the running run', async () => {
            await TestBed.runInInjectionContext(async () => {
                let resolveRun: (n: number) => void = () => undefined;
                const handler = jest.fn(() => new Promise<number>((r) => (resolveRun = r)));
                const cmd = createCommand(handler);

                const first = cmd.triggerAsync(undefined);
                const second = cmd.triggerAsync(undefined);
                resolveRun(1);

                expect(await first).toBe(1);
                expect(await second).toBe(1);
                expect(isTriggerAborted(second)).toBe(false);
                expect(handler).toHaveBeenCalledTimes(1);
            });
        });

        it('should settle a trigger that joins the running run with ABORTED when its own abort signal aborts', async () => {
            await TestBed.runInInjectionContext(async () => {
                const cmd = createCommand(() => new Promise<number>(() => undefined));
                cmd.trigger(1);
                const controller = new AbortController();

                const joined = cmd.triggerAsync(1, { abortSignal: controller.signal });
                controller.abort();

                expect(await joined).toBeUndefined();
                expect(isTriggerAborted(joined)).toBe(true);
                expect(cmd.busy).toBe(true);
            });
        });

        it('should join the running run when triggered with the same arguments while the run starts', async () => {
            await TestBed.runInInjectionContext(async () => {
                let resolveRun: (n: number) => void = () => undefined;
                let joined: Promise<number | undefined> | undefined;
                const handler = jest.fn((): Promise<number> => {
                    // Triggered again before the handler returned, so `triggerAsync` of the run has not returned yet.
                    joined ??= cmd.triggerAsync(1);
                    return new Promise<number>((r) => (resolveRun = r));
                });
                const cmd = createCommand(handler);

                const first = cmd.triggerAsync(1);
                resolveRun(1);

                expect(await first).toBe(1);
                expect(await joined).toBe(1);
                expect(handler).toHaveBeenCalledTimes(1);
            });
        });

        it('should restart the run with other arguments', async () => {
            await TestBed.runInInjectionContext(async () => {
                const handler = jest.fn((n: number | undefined) =>
                    n === 2 ? Promise.resolve(2) : new Promise<number>(() => undefined)
                );
                const cmd = createCommand(handler);

                const first = cmd.triggerAsync(1);
                const second = cmd.triggerAsync(2);

                expect(await second).toBe(2);
                expect(isTriggerAborted(first)).toBe(true);
                expect(handler.mock.calls.map(([n]) => n)).toEqual([1, 2]);
            });
        });
    });

    describe('when a trigger does not start a run', () => {
        it('should count it as aborted when the command ignores triggers while busy', async () => {
            await TestBed.runInInjectionContext(async () => {
                const cmd = createCommandWithSignalsAndStatus(() => new Subject<number>(), {
                    concurrentTriggerBehavior: { type: 'ignore' },
                });
                cmd.trigger();

                const ignored = cmd.triggerAsync();

                expect(await ignored).toBeUndefined();
                expect(isTriggerAborted(ignored)).toBe(true);
            });
        });

        it('should count it as aborted when beforeExecuteHandler returns false', async () => {
            await TestBed.runInInjectionContext(async () => {
                const cmd = createCommandWithSignalsAndStatus(() => 1, { beforeExecuteHandler: () => false });

                const result = cmd.triggerAsync();

                expect(await result).toBeUndefined();
                expect(isTriggerAborted(result)).toBe(true);
            });
        });

        it('should still run the replaced trigger when a queued trigger is aborted (waitForRunning)', async () => {
            await TestBed.runInInjectionContext(async () => {
                const subject = new Subject<number>();
                const handler = jest.fn((n: number) => (n === 0 ? subject : n));
                const cmd = createCommandWithSignalsAndStatus(handler, {
                    concurrentTriggerBehavior: { type: 'waitForRunning' },
                });
                cmd.trigger(0);
                const queued = cmd.triggerAsync(1);
                const controller = new AbortController();
                const aborted = cmd.triggerAsync(2, { abortSignal: controller.signal });

                controller.abort();
                expect(await aborted).toBeUndefined();
                expect(isTriggerAborted(aborted)).toBe(true);

                subject.next(0);
                subject.complete();

                expect(await queued).toBe(1);
                expect(handler.mock.calls.map(([n]) => n)).toEqual([0, 1]);
            });
        });

        it('should not give the place back to a queued trigger that was aborted before (waitForRunning)', async () => {
            await TestBed.runInInjectionContext(async () => {
                const subject = new Subject<string>();
                const handler = jest.fn((args: string) => (args === 'running' ? subject : args));
                const cmd = createCommandWithSignalsAndStatus(handler, {
                    concurrentTriggerBehavior: { type: 'waitForRunning', onlyWhenParamsChanged: true },
                });
                cmd.trigger('running');
                const controllerA = new AbortController();
                const controllerB = new AbortController();
                const a = cmd.triggerAsync('a', { abortSignal: controllerA.signal });
                const b = cmd.triggerAsync('b', { abortSignal: controllerB.signal });
                controllerA.abort();
                controllerB.abort();
                await a;
                await b;

                const again = cmd.triggerAsync('a');
                subject.next('running');
                subject.complete();

                expect(await again).toBe('a');
                expect(isTriggerAborted(again)).toBe(false);
                expect(handler.mock.calls.map(([args]) => args)).toEqual(['running', 'a']);
            });
        });

        it('should wait again when a run started before the queued trigger resumed (waitForRunning)', async () => {
            await TestBed.runInInjectionContext(async () => {
                const first = new Subject<number>();
                const second = new Subject<number>();
                const handler = jest.fn((n: number) => (n === 0 ? first : n === 2 ? second : n));
                const cmd = createCommandWithSignalsAndStatus(handler, {
                    concurrentTriggerBehavior: { type: 'waitForRunning' },
                    afterExecuteHandler: ({ args }) => {
                        if (args === 0) {
                            // Starts right away, since the command is no longer busy.
                            cmd.trigger(2);
                        }
                    },
                });
                cmd.trigger(0);
                const queued = cmd.triggerAsync(1);

                first.next(0);
                first.complete();
                await Promise.resolve();
                await Promise.resolve();

                expect(handler.mock.calls.map(([n]) => n)).toEqual([0, 2]);
                expect(cmd.busy).toBe(true);

                second.next(2);
                second.complete();

                expect(await queued).toBe(1);
                expect(handler.mock.calls.map(([n]) => n)).toEqual([0, 2, 1]);
            });
        });
    });

    describe('when nobody awaits the run', () => {
        it('should leave the error of trigger() unhandled, so it reaches the global error handler', async () => {
            jest.useRealTimers();
            const error = new Error('failed');
            const unhandled: unknown[] = [];
            // Zone.js reports an unhandled rejection to the zone it happened in, which `NgZone` forwards to the `ErrorHandler`.
            const zone = (globalThis as any).Zone.current.fork({
                name: 'unhandled-rejection',
                onHandleError: (_parent: unknown, _current: unknown, _target: unknown, err: any) => {
                    unhandled.push(err?.rejection ?? err);
                    return false;
                },
            });
            const cmd = TestBed.runInInjectionContext(() =>
                createCommandWithSignalsAndStatus<void, void>(() => Promise.reject(error))
            );

            zone.run(() => cmd.trigger());
            await new Promise((resolve) => setTimeout(resolve, 10));

            expect(unhandled).toEqual([error]);
        });
    });

    describe('with an abort signal', () => {
        it('should cancel the run when the signal aborts', async () => {
            await TestBed.runInInjectionContext(async () => {
                const controller = new AbortController();
                const cmd = createCommandWithSignalsAndStatus(() => new Subject<number>(), { isCancellable: true });
                const result = cmd.triggerAsync(undefined, { abortSignal: controller.signal });

                controller.abort();

                expect(await result).toBeUndefined();
                expect(cmd.busy).toBe(false);
            });
        });

        it('should not cancel a later run when the signal of a finished run aborts', async () => {
            await TestBed.runInInjectionContext(async () => {
                const controller = new AbortController();
                const subjects: Subject<number>[] = [];
                const cmd = createCommandWithSignalsAndStatus(
                    () => {
                        const subject = new Subject<number>();
                        subjects.push(subject);
                        return subject;
                    },
                    { isCancellable: true }
                );
                const first = cmd.triggerAsync(undefined, { abortSignal: controller.signal });
                subjects[0].next(1);
                subjects[0].complete();
                expect(await first).toBe(1);

                const second = cmd.triggerAsync();
                controller.abort();

                expect(cmd.busy).toBe(true);
                subjects[1].next(2);
                subjects[1].complete();
                expect(await second).toBe(2);
            });
        });

        it('should remove its listener from the signal when the run settles', async () => {
            await TestBed.runInInjectionContext(async () => {
                const controller = new AbortController();
                const removeEventListener = jest.spyOn(controller.signal, 'removeEventListener');
                const cmd = createCommandWithSignalsAndStatus(() => Promise.resolve(1), { isCancellable: true });

                await cmd.triggerAsync(undefined, { abortSignal: controller.signal });

                expect(removeEventListener).toHaveBeenCalledWith('abort', expect.any(Function));
            });
        });
    });

    it('should report the error of an observable handler once', async () => {
        await TestBed.runInInjectionContext(async () => {
            const error = new Error('failed');
            const afterExecuteHandler = jest.fn();
            const cmd = createCommandWithSignalsAndStatus(() => new Observable<number>((s) => s.error(error)), {
                afterExecuteHandler,
            });
            const errors: Error[] = [];
            let completedCount = 0;
            cmd.error$.subscribe((e) => errors.push(e));
            cmd.completed$.subscribe(() => completedCount++);

            await expect(cmd.triggerAsync()).rejects.toBe(error);

            expect(errors).toEqual([error]);
            expect(completedCount).toBe(1);
            expect(afterExecuteHandler).toHaveBeenCalledTimes(1);
            expect(cmd.busy).toBe(false);
        });
    });

    it('should emit completed$ when cancel() is called', () => {
        TestBed.runInInjectionContext(() => {
            const subject = new Subject<void>();
            const cmd = createCommandWithSignalsAndStatus<void, void>(() => subject);
            const isCompletedValues: boolean[] = [];
            cmd.completed$.subscribe((value) => isCompletedValues.push(true));
            cmd.trigger();
            cmd.cancel();
            expect(isCompletedValues).toEqual([true]);
        });
    });

    it('should run inner beforeExecuteHandler before outer beforeExecuteHandler', () => {
        TestBed.runInInjectionContext(() => {
            const outerBeforeExecuteHandler = jest.fn<() => void>();
            const innerBeforeExecuteHandler = jest.fn<() => void>();
            const handler = jest.fn<() => void>();
            const cmd = createCommandWithSignalsAndStatus<void, void>(handler, {
                beforeExecuteHandler: outerBeforeExecuteHandler,
            });
            cmd.addOnBeforeExecuteHandler(innerBeforeExecuteHandler);
            cmd.trigger();

            expectToBeCalledBefore(innerBeforeExecuteHandler, outerBeforeExecuteHandler);
        });
    });

    it('should run outer afterExecuteHandler before inner afterExecuteHandler', () => {
        TestBed.runInInjectionContext(() => {
            const outerAfterExecuteHandler = jest.fn<() => void>();
            const innerAfterExecuteHandler = jest.fn<() => void>();
            const handler = jest.fn<() => void>();
            const cmd = createCommandWithSignalsAndStatus<void, void>(handler, {
                afterExecuteHandler: outerAfterExecuteHandler,
            });
            cmd.addOnAfterExecuteHandler(innerAfterExecuteHandler);
            cmd.trigger();

            expectToBeCalledBefore(innerAfterExecuteHandler, outerAfterExecuteHandler);
        });
    });

    it('should execute all beforeExecuteHandlers even after calling multiple addOnAfterExecuteHandler', () => {
        TestBed.runInInjectionContext(() => {
            const result: number[] = [];

            const innerBeforeExecuteHandler = () => {
                result.push(0);
            };
            const outerBeforeExecuteHandler = () => {
                result.push(1);
            };
            const outerBeforeExecuteHandler2 = () => {
                result.push(2);
            };
            const handler = jest.fn<() => void>().mockName('handler');
            const cmd = createCommandWithSignalsAndStatus<void, void>(handler, {
                beforeExecuteHandler: innerBeforeExecuteHandler,
            });

            cmd.addOnBeforeExecuteHandler(outerBeforeExecuteHandler);
            cmd.addOnBeforeExecuteHandler(outerBeforeExecuteHandler2);
            cmd.trigger();

            expect(handler).toHaveBeenCalled();

            expect(result).toEqual([2, 1, 0]);
        });
    });

    it('should not throw when calling trigger and error is thrown sync', () => {
        TestBed.runInInjectionContext(() => {
            const cmd = createCommandWithSignalsAndStatus<void, void>(() => {
                throw new Error();
            });

            expect(() => cmd.trigger()).not.toThrow();
        });
    });

    it('should set error signal', () => {
        const results: any[] = [];
        TestBed.runInInjectionContext(() => {
            const handler = () => {
                throw new Error('error');
            };
            const cmd = createCommandWithSignalsAndStatus<void, void>(handler);

            effect(() => {
                results.push(cmd.errorSignal());
            });

            TestBed.tick();

            cmd.trigger();

            TestBed.tick();
        });
        expect(results).toEqual([undefined, new Error('error')]);
    });

    it('should set busy signal', () => {
        const results: any[] = [];
        TestBed.runInInjectionContext(() => {
            const subject = new Subject<void>();
            const handler = () => subject;
            const cmd = createCommandWithSignalsAndStatus<void, void>(handler);

            effect(() => {
                const result = cmd.busySignal();
                results.push(result);
            });

            TestBed.tick();
            cmd.trigger();
            TestBed.tick();
            subject.complete();
            TestBed.tick();
        });

        expect(results).toEqual([false, true, false]);
    });

    it('should set result signal', () => {
        const results: any[] = [];
        TestBed.runInInjectionContext(() => {
            const handler = () => 1;
            const cmd = createCommandWithSignalsAndStatus(handler);

            effect(() => {
                const result = cmd.resultSignal();
                results.push(result);
            });

            cmd.trigger();
            TestBed.tick();
        });

        expect(results).toEqual([1]);
    });

    it('should register status busy operation', () => {
        jest.useFakeTimers();
        const results: any[] = [];
        TestBed.overrideProvider(StatusHubService, {
            useValue: {
                register: (obs: Observable<StatusEvent>) =>
                    obs
                        .pipe(
                            finalize(() => results.push('completed')),
                            map((ev) => ev.busy),
                            distinctUntilChanged()
                        )
                        .subscribe((busy) => results.push(busy)),
            },
        });

        TestBed.runInInjectionContext(() => {
            const resultSubject = new Subject<void>();
            const cmd = createCommandWithSignalsAndStatus(() => resultSubject);

            cmd.trigger();

            jest.runAllTimers();

            resultSubject.complete();

            jest.runAllTimers();
        });

        expect(results).toEqual([false, true, false, 'completed']);
    });

    it('should register status error', () => {
        const results: any[] = [];
        TestBed.overrideProvider(StatusHubService, {
            useValue: {
                register: (obs: Observable<StatusEvent>) =>
                    obs
                        .pipe(
                            finalize(() => results.push('completed')),
                            map((ev) => ev.error),
                            distinctUntilChanged()
                        )
                        .subscribe((err) => results.push(err)),
            },
        });

        TestBed.runInInjectionContext(() => {
            const cmd = createCommandWithSignalsAndStatus(() => {
                throw new Error('error');
            });

            jest.runAllTimers();
            cmd.trigger();
            jest.runAllTimers();
        });

        expect(results).toEqual([undefined, new Error('error'), 'completed']);
    });

    describe('lastInvokedWithArgs', () => {
        it('should be undefined before the first result', () => {
            TestBed.runInInjectionContext(() => {
                const cmd = createCommandWithSignalsAndStatus((args: string) => args);
                expect(cmd.lastInvokedWithArgs).toBeUndefined();
            });
        });

        it.each([
            ['a sync result', (args: string) => `${args}!`],
            ['a promise', (args: string) => Promise.resolve(`${args}!`)],
            ['an observable', (args: string) => timer(10).pipe(map(() => `${args}!`))],
        ])('should hold the arguments of the run that produced the result for %s', async (_, handler) => {
            await TestBed.runInInjectionContext(async () => {
                const cmd = createCommandWithSignalsAndStatus<string, string>(handler);
                const pending = cmd.triggerAsync('A');
                jest.advanceTimersByTime(10);
                await pending;

                expect(cmd.result).toBe('A!');
                expect(cmd.lastInvokedWithArgs).toBe('A');
            });
        });

        it('should already hold the arguments when result$ emits', () => {
            TestBed.runInInjectionContext(() => {
                const cmd = createCommandWithSignalsAndStatus((args: string) => args);
                const seen: (string | undefined)[] = [];
                cmd.result$.subscribe(() => seen.push(cmd.lastInvokedWithArgs));

                cmd.trigger('A');
                cmd.trigger('B');

                expect(seen).toEqual(['A', 'B']);
            });
        });

        it('should hold the arguments of the run for every result of an observable', () => {
            TestBed.runInInjectionContext(() => {
                const source = new Subject<string>();
                const cmd = createCommandWithSignalsAndStatus((args: string) =>
                    source.pipe(map((r) => `${args}:${r}`))
                );
                const seen: (string | undefined)[] = [];
                cmd.result$.subscribe((r) => seen.push(`${r} (${cmd.lastInvokedWithArgs})`));

                cmd.trigger('A');
                source.next('1');
                source.next('2');

                expect(seen).toEqual(['A:1 (A)', 'A:2 (A)']);
            });
        });

        it('should keep the arguments of the previous result when a run fails', async () => {
            await TestBed.runInInjectionContext(async () => {
                const cmd = createCommandWithSignalsAndStatus((args: string) => {
                    if (args === 'fail') {
                        throw new Error('error');
                    }
                    return args;
                });

                await cmd.triggerAsync('A');
                await expect(cmd.triggerAsync('fail')).rejects.toThrow('error');

                expect(cmd.result).toBe('A');
                expect(cmd.lastInvokedWithArgs).toBe('A');
            });
        });

        it('should hold the arguments of the new run when a running run is cancelled', () => {
            TestBed.runInInjectionContext(() => {
                const cmd = createCommandWithSignalsAndStatus(
                    (args: string) => timer(100).pipe(map(() => `${args}!`)),
                    { isCancellable: true, concurrentTriggerBehavior: { type: 'cancelRunning' } }
                );

                cmd.trigger('A');
                jest.advanceTimersByTime(50);
                cmd.trigger('B');
                jest.advanceTimersByTime(100);

                expect(cmd.result).toBe('B!');
                expect(cmd.lastInvokedWithArgs).toBe('B');
            });
        });
    });
});

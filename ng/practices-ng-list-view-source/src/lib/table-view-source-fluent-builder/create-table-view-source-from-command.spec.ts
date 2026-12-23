import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { command, QueryCommand } from '@nexplore/practices-ng-commands';
import { delay, of } from 'rxjs';
import { OrderDirection } from '../types';
import { createTableViewSourceFromCommand } from './create-table-view-source-from-command';

describe('fromCommand', () => {
    class TestDto {
        constructor(
            public name: string,
            public age: number
        ) {}
    }

    beforeAll(() => {
        jest.useFakeTimers();
    });

    it('should create table view source from command', () => {
        TestBed.runInInjectionContext(() => {
            class TestDto {
                constructor(
                    public name: string,
                    public age: number
                ) {}
            }

            const cmd = command.action(() => [new TestDto('Test', 22)]);

            const vs = createTableViewSourceFromCommand(cmd, {
                columns: ['name', 'age'],
                orderBy: 'name',
            });

            expect(vs).toBeDefined();
        });
    });

    it('should update table view source pageData$ when command triggered and receives new result', () => {
        TestBed.runInInjectionContext(() => {
            const results: TestDto[][] = [];

            const cmd = command.action((count: number) =>
                Array.from({ length: count }, (_, i) => new TestDto(`Test ${i}`, i))
            );

            const vs = createTableViewSourceFromCommand(cmd, {
                columns: ['name', 'age'],
                orderBy: 'name',
            });

            vs.pageData$.subscribe((data) => results.at(-1)?.length !== data?.length && results.push(data));
            jest.runAllTimers();
            TestBed.tick();

            cmd.trigger(1);
            jest.runAllTimers();
            TestBed.tick();

            cmd.trigger(3);
            jest.runAllTimers();
            TestBed.tick();

            expect(results.map((r) => r.length)).toEqual([0, 1, 3]);
        });
    });

    it('should by default NOT trigger the command when the view source is created', () => {
        TestBed.runInInjectionContext(() => {
            const results: string[] = [];

            const cmd = command.action((count: number) =>
                Array.from({ length: count }, (_, i) => new TestDto(`Test ${i}`, i))
            );
            cmd.triggered$.subscribe(() => results.push('triggered'));

            createTableViewSourceFromCommand(cmd, {
                columns: ['name', 'age'],
                orderBy: 'name',
            });

            jest.runAllTimers();
            TestBed.tick();

            expect(results).toEqual([]);
        });
    });

    it('should by default NOT trigger the command when refresh is called', () => {
        TestBed.runInInjectionContext(() => {
            const results: string[] = [];

            const cmd = command.action((count: number) =>
                Array.from({ length: count }, (_, i) => new TestDto(`Test ${i}`, i))
            );
            cmd.triggered$.subscribe(() => results.push('triggered'));

            const vs = createTableViewSourceFromCommand(cmd, {
                columns: ['name', 'age'],
                orderBy: 'name',
            });

            vs.refresh();
            jest.runAllTimers();
            TestBed.tick();

            expect(results).toEqual([]);
        });
    });

    it('should trigger the command when refresh is called and triggerQueryCommandWithFilter is true', () => {
        TestBed.runInInjectionContext(() => {
            const results: string[] = [];

            const cmd = command.action((count: number) =>
                Array.from({ length: count }, (_, i) => new TestDto(`Test ${i}`, i))
            );
            cmd.triggered$.subscribe(() => results.push('triggered'));

            const vs = createTableViewSourceFromCommand(cmd, {
                columns: ['name', 'age'],
                orderBy: 'name',
                triggerQueryCommandWithFilter: true,
            });

            vs.filter(3);

            jest.runAllTimers();
            TestBed.tick();

            expect(results).toEqual(['triggered']);
        });
    });

    it('should update table view source data when command is configured withMutableResult', () => {
        TestBed.runInInjectionContext(() => {
            const results: TestDto[][] = [];

            const cmd = command.query
                .withManualTrigger((count: number) =>
                    Array.from({ length: count }, (_, i) => new TestDto(`Test ${i}`, i))
                )
                .withMutableResult();

            const vs = createTableViewSourceFromCommand(cmd, {
                columns: ['name', 'age'],
                orderBy: 'name',
            });

            vs.pageData$.subscribe((data) => results.at(-1)?.length !== data?.length && results.push(data));
            jest.runAllTimers();
            TestBed.tick();

            cmd.trigger(1);
            jest.runAllTimers();
            TestBed.tick();

            cmd.resultSignal.set([new TestDto('Test 1', 1), new TestDto('Test 2', 2), new TestDto('Test 3', 3)]);
            jest.runAllTimers();
            TestBed.tick();

            expect(results.map((r) => r.length)).toEqual([0, 1, 3]);
        });
    });

    describe('with triggerQueryCommandWithFilter', () => {
        async function flush() {
            for (let i = 0; i < 5; i++) {
                await jest.advanceTimersByTimeAsync(500);
                TestBed.tick();
            }
        }

        type CountFilter = { count?: number };

        function createQuery(handlerCalls: unknown[], delayMs = 50, autoTrigger = false) {
            const handler = (filter: CountFilter | void) => {
                handlerCalls.push(filter);
                const count = (filter as CountFilter | undefined)?.count ?? 0;
                return of(Array.from({ length: count }, (_, i) => new TestDto(`Test ${i}`, i))).pipe(delay(delayMs));
            };
            return TestBed.runInInjectionContext(() =>
                autoTrigger ? command.query.withAutoTrigger(handler) : command.query.withManualTrigger(handler)
            ) as QueryCommand<CountFilter, TestDto[]>;
        }

        async function createTable(cmd: QueryCommand<CountFilter, TestDto[]>, results: number[]) {
            const vs = TestBed.runInInjectionContext(() =>
                createTableViewSourceFromCommand<TestDto, CountFilter>(cmd, {
                    columns: ['name', 'age'],
                    orderBy: 'name',
                    triggerQueryCommandWithFilter: true,
                })
            );
            vs.pageData$.subscribe((data) => results.push(data.length));
            await flush();
            return vs;
        }

        it('should call the handler only once when the command is created withAutoTrigger', async () => {
            const args: unknown[] = [];
            await createTable(createQuery(args, 50, true), []);

            expect(args).toEqual([undefined]);
        });

        it('should show the result of an external trigger with the same filter without calling the handler again', async () => {
            const args: unknown[] = [];
            const results: number[] = [];
            const cmd = createQuery(args);
            const vs = await createTable(cmd, results);
            vs.filter({ count: 2 });
            await flush();

            cmd.trigger({ count: 2 });
            await flush();

            expect(args).toEqual([{}, { count: 2 }, { count: 2 }]);
            expect(results.at(-1)).toBe(2);
        });

        it('should trigger the command with its own filter when an external trigger used other arguments', async () => {
            const args: unknown[] = [];
            const results: number[] = [];
            const cmd = createQuery(args);
            const vs = await createTable(cmd, results);
            vs.filter({ count: 2 });
            await flush();

            cmd.trigger({ count: 5 });
            await flush();

            expect(args).toEqual([{}, { count: 2 }, { count: 5 }, { count: 2 }]);
            expect(results.at(-1)).toBe(2);
        });

        it('should not lose a filter change while a slow run with another filter is still loading', async () => {
            const args: unknown[] = [];
            const results: number[] = [];
            const vs = await createTable(createQuery(args, 1000), results);

            vs.filter({ count: 1 });
            await jest.advanceTimersByTimeAsync(400);
            vs.filter({ count: 3 });
            await flush();
            await flush();

            expect(args).toEqual([{}, { count: 1 }, { count: 3 }]);
            expect(results.at(-1)).toBe(3);
        });

        it('should not trigger the command again when only the ordering changes', async () => {
            const args: unknown[] = [];
            const results: number[] = [];
            const vs = await createTable(createQuery(args), results);
            vs.filter({ count: 2 });
            await flush();

            vs.sort([{ field: 'age', direction: OrderDirection.Desc }]);
            await flush();

            expect(args).toEqual([{}, { count: 2 }]);
            expect(results.at(-1)).toBe(2);
        });

        it('should trigger the command again on refresh(), even though it holds the result for the filter', async () => {
            const args: unknown[] = [];
            const results: number[] = [];
            const vs = await createTable(createQuery(args), results);
            vs.filter({ count: 2 });
            await flush();

            vs.refresh();
            await flush();

            expect(args).toEqual([{}, { count: 2 }, { count: 2 }]);
            expect(results.at(-1)).toBe(2);
        });

        it('should trigger the command once on refresh() when a prefetch loads before the page', async () => {
            const args: unknown[] = [];
            const results: number[] = [];
            const vs = await createTable(createQuery(args), results);
            vs.filter({ count: 2 });
            await flush();

            vs.refresh();
            vs.prefetchNextPage(0, 15).subscribe();
            await flush();

            expect(args).toEqual([{}, { count: 2 }, { count: 2 }]);
            expect(results.at(-1)).toBe(2);
        });

        it('should not lose refresh() to a prefetch that stops while waiting for a running run', async () => {
            const args: unknown[] = [];
            const cmd = createQuery(args, 1000);
            const vs = await createTable(cmd, []);
            vs.filter({ count: 2 });
            await flush();
            await flush();

            cmd.trigger({ count: 2 });
            vs.refresh();
            vs.prefetchNextPage(0, 15).subscribe().unsubscribe();
            await flush();
            await flush();

            expect(args).toEqual([{}, { count: 2 }, { count: 2 }, { count: 2 }]);
        });

        it('should trigger the command on refresh() even while a run with the same filter is still running', async () => {
            const args: unknown[] = [];
            const vs = await createTable(createQuery(args, 1000), []);
            vs.filter({ count: 2 });
            await jest.advanceTimersByTimeAsync(400);

            vs.refresh();
            await flush();
            await flush();

            expect(args).toEqual([{}, { count: 2 }, { count: 2 }]);
        });

        it('should trigger the command with a filter that is not an object', async () => {
            const args: unknown[] = [];
            const results: number[] = [];
            const cmd = TestBed.runInInjectionContext(() =>
                command.query.withManualTrigger((count: number) => {
                    args.push(count);
                    return of(Array.from({ length: count ?? 0 }, (_, i) => new TestDto(`Test ${i}`, i)));
                })
            );
            const vs = TestBed.runInInjectionContext(() =>
                createTableViewSourceFromCommand<TestDto, number>(cmd, {
                    columns: ['name', 'age'],
                    orderBy: 'name',
                    triggerQueryCommandWithFilter: true,
                })
            );
            vs.pageData$.subscribe((data) => results.push(data.length));
            await flush();

            vs.filter(3);
            await flush();

            expect(args).toEqual([{}, 3]);
            expect(results.at(-1)).toBe(3);
        });

        it('should cancel a slow run of a command that cancels running triggers when a filter that is not an object changes', async () => {
            const args: unknown[] = [];
            const results: number[] = [];
            const cmd = TestBed.runInInjectionContext(() =>
                command.query.withManualTrigger(
                    (count: number) => {
                        args.push(count);
                        const data = Array.from({ length: count ?? 0 }, (_, i) => new TestDto(`Test ${i}`, i));
                        return of(data).pipe(delay(count === 5 ? 100_000 : 50));
                    },
                    { concurrentTriggerBehavior: { type: 'cancelRunning' } }
                )
            );
            const vs = TestBed.runInInjectionContext(() =>
                createTableViewSourceFromCommand<TestDto, number>(cmd, {
                    columns: ['name', 'age'],
                    orderBy: 'name',
                    triggerQueryCommandWithFilter: true,
                })
            );
            vs.pageData$.subscribe((data) => results.push(data.length));
            await flush();

            vs.filter(5);
            await flush();
            vs.filter(6);
            await flush();

            expect(args).toEqual([{}, 5, 6]);
            expect(results.at(-1)).toBe(6);
        });

        it('should show an empty list when the command getter provides no command', async () => {
            const results: number[] = [];
            const vs = TestBed.runInInjectionContext(() =>
                createTableViewSourceFromCommand<TestDto, CountFilter>(
                    () => undefined as unknown as QueryCommand<CountFilter, TestDto[]>,
                    { columns: ['name', 'age'], orderBy: 'name', triggerQueryCommandWithFilter: true }
                )
            );
            const errors: unknown[] = [];
            vs.error$.subscribe((e) => e && errors.push(e));
            vs.pageData$.subscribe((data) => results.push(data.length));
            await flush();

            expect(results.at(-1)).toBe(0);
            expect(errors).toEqual([]);
        });

        it('should not trigger each other endlessly when two table view sources share the command with different filters', async () => {
            const args: unknown[] = [];
            const resultsA: number[] = [];
            const resultsB: number[] = [];
            const cmd = createQuery(args);
            const a = await createTable(cmd, resultsA);
            const b = await createTable(cmd, resultsB);

            a.filter({ count: 1 });
            b.filter({ count: 2 });
            await flush();
            const callsAfterFilter = args.length;

            await jest.advanceTimersByTimeAsync(10_000);
            TestBed.tick();

            expect(args.length).toBe(callsAfterFilter);
            expect(resultsA.at(-1)).toBe(1);
            expect(resultsB.at(-1)).toBe(2);
        });

        it('should keep its data and end the busy state when the run of refresh() is cancelled', async () => {
            const args: unknown[] = [];
            const results: number[] = [];
            const busy: boolean[] = [];
            let slow = false;
            const cmd = TestBed.runInInjectionContext(() =>
                command.query.withManualTrigger((filter: CountFilter | undefined) => {
                    args.push(filter);
                    const count = filter?.count ?? 0;
                    const data = Array.from({ length: count }, (_, i) => new TestDto(`Test ${i}`, i));
                    return of(data).pipe(delay(slow ? 100_000 : 50));
                })
            ) as QueryCommand<CountFilter, TestDto[]>;
            const vs = await createTable(cmd, results);
            vs.busy$.subscribe((b) => busy.push(b));
            vs.filter({ count: 2 });
            await flush();

            slow = true;
            vs.refresh();
            await jest.advanceTimersByTimeAsync(400);
            expect(busy.at(-1)).toBe(true);

            cmd.cancel();
            await flush();

            expect(args).toEqual([{}, { count: 2 }, { count: 2 }]);
            expect(busy.at(-1)).toBe(false);
            expect(results.at(-1)).toBe(2);
        });

        it('should trigger the new command when the command changes and ignore a late result of the previous one', async () => {
            const args1: unknown[] = [];
            const args2: unknown[] = [];
            const results: number[] = [];
            const cmd1 = createQuery(args1, 1000);
            const cmd2 = createQuery(args2);
            const commandSignal = signal(cmd1);
            const vs = TestBed.runInInjectionContext(() =>
                createTableViewSourceFromCommand<TestDto, CountFilter>(commandSignal, {
                    columns: ['name', 'age'],
                    orderBy: 'name',
                    triggerQueryCommandWithFilter: true,
                })
            );
            vs.pageData$.subscribe((data) => results.push(data.length));
            await flush();

            vs.filter({ count: 1 });
            await jest.advanceTimersByTimeAsync(400);
            commandSignal.set(cmd2);
            await flush();
            await flush();

            expect(args1).toEqual([{}, { count: 1 }]);
            expect(args2).toEqual([{ count: 1 }]);
            expect(results.at(-1)).toBe(1);

            cmd1.trigger({ count: 5 });
            await flush();

            expect(results.at(-1)).toBe(1);
        });
    });
});

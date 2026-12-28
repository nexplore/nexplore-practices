import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { firstValueFrom, lastValueFrom, of, Subject } from 'rxjs';
import type { StatusEvent, StatusHubConfig } from './model';
import { StatusHubService } from './status-hub.service';
import type { StatusMap } from './status-hub.util-internal';
import { getLatestStatusEventsList$ } from './status-hub.util-internal';

describe('getLatestStatusEventsList', () => {
    const config: StatusHubConfig = {
        maxVisibleEventCount: 3,
        messageEventTimeToLiveMs: 3000,
    };

    it('Should ignore double errors', async () => {
        const error = new Error('Test error');
        const now = performance.now();
        const eventMap: StatusMap = {
            ['0']: {
                error,
                timestamp: now - 10,
                busy: false,
                dismiss: () => {},
                autohide: false,
            },
            ['1']: {
                error,
                timestamp: now,
                busy: false,
                dismiss: () => {},
                autohide: false,
            },
        };

        const result = await lastValueFrom(getLatestStatusEventsList$(of(eventMap), config));

        expect(result).toEqual([eventMap['1']]);
    });

    it('Should ignore double errors with same message only', async () => {
        const now = performance.now();
        const eventMap: StatusMap = {
            ['0']: {
                error: new Error('Test error'),
                timestamp: now - 10,
                busy: false,
                dismiss: () => {},
                autohide: false,
            },
            ['1']: {
                error: new Error('Test error'),
                timestamp: now,
                busy: false,
                dismiss: () => {},
                autohide: false,
            },
        };

        const result = await lastValueFrom(getLatestStatusEventsList$(of(eventMap), config));

        expect(result).toEqual([eventMap['1']]);
    });

    it('Should not ignore different errors', async () => {
        const now = performance.now();
        const eventMap: StatusMap = {
            ['0']: {
                error: new Error('Test error 1'),
                timestamp: now - 10,
                busy: false,
                dismiss: () => {},
                autohide: false,
            },
            ['1']: {
                error: new Error('Test error 2'),
                timestamp: now,
                busy: false,
                dismiss: () => {},
                autohide: false,
            },
        };

        const result = await lastValueFrom(getLatestStatusEventsList$(of(eventMap), config));

        expect(result).toEqual([eventMap['1'], eventMap['0']]);
    });

    it('Should ignore double errors, even though their ids differ', async () => {
        const error = new Error('Test error');
        const now = performance.now();
        const eventMap: StatusMap = {
            ['0']: { error, timestamp: now - 10, id: 1, busy: false, dismiss: () => {}, autohide: false },
            ['1']: { error, timestamp: now, id: 2, busy: false, dismiss: () => {}, autohide: false },
        };

        const result = await lastValueFrom(getLatestStatusEventsList$(of(eventMap), config));

        expect(result).toEqual([eventMap['1']]);
    });
});

describe('StatusHubService', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('Should assign unique ids to events with the same timestamp', async () => {
        jest.spyOn(performance, 'now').mockReturnValue(1000);
        const statusHub = new StatusHubService();

        statusHub.register(of<StatusEvent>({ busy: false, error: 'Error' }));
        statusHub.register(of<StatusEvent>({ busy: false, success: 'Success' }));

        const events = await firstValueFrom(statusHub.latestStatusEvents$);

        expect(events.map((ev) => ev.timestamp)).toEqual([1000, 1000]);
        expect(events.every((ev) => typeof ev.id === 'number')).toBe(true);
        expect(new Set(events.map((ev) => ev.id)).size).toBe(2);
    });

    it('Should assign a new id when an event of an operation is updated', () => {
        const statusHub = new StatusHubService();
        const operation = new Subject<StatusEvent>();
        const ids: (number | undefined)[] = [];
        const subscription = statusHub.latestStatusEvents$.subscribe((events) => ids.push(events[0]?.id));

        statusHub.register(operation);
        operation.next({ busy: false, error: 'First' });
        operation.next({ busy: false, error: 'Second' });
        subscription.unsubscribe();

        const definedIds = ids.filter((id) => id !== undefined);
        expect(definedIds.length).toBeGreaterThanOrEqual(2);
        expect(new Set(definedIds).size).toBe(definedIds.length);
    });
});

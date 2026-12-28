import { expect, it } from '@jest/globals';
import '@angular/compiler';
import { TextEncoder } from 'node:util';
import { log, trace } from '@nexplore/practices-ng-logging';
import { feedbackLogging } from './index';

it('collects topic and context until stopped', () => {
    Object.assign(globalThis, { TextEncoder });
    const source = feedbackLogging();
    const stop = source.start?.();
    log('catalog', 'open', 'ready');
    trace('catalog', 'close', 'done');
    stop?.();
    log('catalog', 'later');
    expect(source.collect()).toEqual(['log catalog open ready', 'trace catalog close done']);
});

import { expect, it, jest } from '@jest/globals';
import { addLogListener, log, trace } from './logging.util';

it('observes disabled topics and detaches independently of console configuration', () => {
    const listener = jest.fn();
    const remove = addLogListener(listener);
    log('quiet', 'context', 1);
    trace('quiet', { count: 2 });
    remove();
    log('quiet', 'later');
    expect(listener.mock.calls).toEqual([
        [{ level: 'log', topic: 'quiet', context: 'context', messages: [1] }],
        [{ level: 'trace', topic: 'quiet', context: undefined, messages: [{ count: 2 }] }],
    ]);
});

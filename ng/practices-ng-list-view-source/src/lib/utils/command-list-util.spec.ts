import { isEmptyFilter, isSameFilter } from './command-list-util';

describe('command-list-util', () => {
    describe('isEmptyFilter', () => {
        it.each([undefined, null, '', {}, { name: '' }, { name: null }])('should count %p as empty', (filter) => {
            expect(isEmptyFilter(filter)).toBe(true);
        });

        it.each([0, 5, 'a', { name: 'a' }])('should count %p as set', (filter) => {
            expect(isEmptyFilter(filter)).toBe(false);
        });
    });

    describe('isSameFilter', () => {
        it('should compare a filter that is a value with ===', () => {
            expect(isSameFilter(5, 5)).toBe(true);
            expect(isSameFilter(5, 6)).toBe(false);
            expect(isSameFilter({ count: 5 }, 5)).toBe(false);
        });

        it('should compare objects shallowly, ignoring empty values', () => {
            expect(isSameFilter({ name: 'a', age: '' }, { name: 'a' })).toBe(true);
            expect(isSameFilter({ name: 'a' }, { name: 'b' })).toBe(false);
            expect(isSameFilter({ name: 'a' }, {})).toBe(false);
        });

        it.each([{}, undefined, null, '', { name: '' }])(
            'should match arguments that are not an object with the empty filter %p',
            (filter) => {
                expect(isSameFilter(5, filter)).toBe(true);
                expect(isSameFilter(undefined, filter)).toBe(true);
            }
        );
    });
});

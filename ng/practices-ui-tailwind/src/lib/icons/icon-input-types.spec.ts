import { describe, expect, it } from '@jest/globals';
import { IconDirection, IconDirectionInput, IconSize, IconSizeInput } from './icon.interface';
import { resolveIconRotation } from './util';

describe('icon inputs', () => {
    it('accept the string values of the enums, as used by static template attributes', () => {
        // Compile time check: `direction="left"` and `size="m"` in a template must type check
        const direction: IconDirectionInput = 'left';
        const size: IconSizeInput = 'm';

        expect(direction).toBe(IconDirection.LEFT);
        expect(size).toBe(IconSize.M);
    });

    it('resolveIconRotation rotates for enum members and their string values alike', () => {
        const fromEnum = resolveIconRotation(IconDirection.LEFT, IconDirection.RIGHT);
        const fromString = resolveIconRotation('left', 'right');

        expect(fromString).toBe(fromEnum);
        expect(fromString).toBe('180');
    });

    it('resolveIconRotation returns null without a direction', () => {
        expect(resolveIconRotation(undefined, 'right')).toBeNull();
    });
});

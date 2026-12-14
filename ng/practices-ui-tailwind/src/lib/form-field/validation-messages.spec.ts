import '@angular/compiler';
import { describe, expect, it } from '@jest/globals';
import { PuiValidationError } from '@nexplore/practices-ng-forms/signal-forms';
import { interpolateLabel } from '../labels/labels';
import { toValidationMessages } from './validation-messages';

describe('validation label parameters', () => {
    it('passes named details to label interpolation', () => {
        const [error] = toValidationMessages([new PuiValidationError('minlength', { requiredLength: 4 })]);
        expect(interpolateLabel('At least {{requiredLength}} characters', error.param)).toBe('At least 4 characters');
    });

    it.each([true, null, 'invalid', 42, ['detail']])('omits non-record payload %p', (payload) => {
        const [error] = toValidationMessages([new PuiValidationError('custom', payload, 'Try again')]);
        expect(error).toEqual({ key: 'Messages.Validation_Custom', param: undefined, message: 'Try again' });
    });
});

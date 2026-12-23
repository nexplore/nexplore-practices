import { signal } from '@angular/core';
import type { INswagGeneratedType } from '../utils/form.types';
import { resolveValueAccessorEntityDto } from './resolve-value-accessor-entity-dto';

class PersonDto implements INswagGeneratedType {
    public name?: string;
    public init(data?: { name?: string }) {
        this.name = data?.name;
    }
    public toJSON() {
        return { name: this.name };
    }
}

function dto(name: string) {
    const value = new PersonDto();
    value.init({ name });
    return value;
}

describe('resolveValueAccessorEntityDto', () => {
    it('uses the DTO provided by getValueAccessorEntityDto, even if no DTO was written yet', () => {
        const provided = dto('provided');

        expect(resolveValueAccessorEntityDto({ getValueAccessorEntityDto: () => provided }, null)).toBe(provided);
    });

    it('prefers the DTO provided by the component over the last written value', () => {
        const provided = dto('provided');

        expect(resolveValueAccessorEntityDto({ getValueAccessorEntityDto: () => provided }, dto('written'))).toBe(
            provided
        );
    });

    it('uses the DTO of getValueAccessorEntityDtoSignalToAutoResetForm', () => {
        const provided = dto('signal');

        expect(
            resolveValueAccessorEntityDto(
                { getValueAccessorEntityDtoSignalToAutoResetForm: () => signal(provided) },
                null
            )
        ).toBe(provided);
    });

    it('prefers a DTO written later (e.g. reset by the parent form) over the DTO of the signal', () => {
        const fromSignal = dto('signal');
        const written = dto('written by the parent');

        expect(
            resolveValueAccessorEntityDto(
                { getValueAccessorEntityDtoSignalToAutoResetForm: () => signal(fromSignal) },
                written
            )
        ).toBe(written);
    });

    it('uses the DTO of the signal if the last written value is not a DTO', () => {
        const fromSignal = dto('signal');

        expect(
            resolveValueAccessorEntityDto(
                { getValueAccessorEntityDtoSignalToAutoResetForm: () => signal(fromSignal) },
                { name: 'plain object' }
            )
        ).toBe(fromSignal);
    });

    it('uses the DTO of the signal again after the parent form wrote null (e.g. control.reset())', () => {
        const fromSignal = dto('signal');
        const instance = { getValueAccessorEntityDtoSignalToAutoResetForm: () => signal(fromSignal) };

        expect(resolveValueAccessorEntityDto(instance, dto('written before the reset'))).not.toBe(fromSignal);
        expect(resolveValueAccessorEntityDto(instance, null)).toBe(fromSignal);
    });

    it('falls back to the last written value if it is a DTO', () => {
        const written = dto('written');

        expect(resolveValueAccessorEntityDto({ getValueAccessorEntityDto: () => null }, written)).toBe(written);
    });

    it('returns null if neither the component nor the last written value provide a DTO', () => {
        expect(resolveValueAccessorEntityDto({}, { name: 'plain object' })).toBeNull();
        expect(resolveValueAccessorEntityDto({}, null)).toBeNull();
    });
});

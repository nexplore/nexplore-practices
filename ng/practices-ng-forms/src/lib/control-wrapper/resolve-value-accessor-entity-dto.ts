import type { Signal } from '@angular/core';
import { isDto } from '../utils/dto-nswag-utils';
import type { INswagGeneratedType } from '../utils/form.types';

/**
 * Returns the DTO to clone the form value with:
 *
 * 1. the DTO returned by `getValueAccessorEntityDto`,
 * 2. else the last written value if it is a DTO: values written by the parent form (`writeValue`, e.g. `reset(dto)`) and
 *    by the DTO signal both end up there, so it is the most recent DTO,
 * 3. else the DTO of `getValueAccessorEntityDtoSignalToAutoResetForm` (e.g. before the signal effect wrote it).
 *
 * Internal: kept in its own file so that the package index does not export it.
 */
export function resolveValueAccessorEntityDto(
    instance: {
        getValueAccessorEntityDto?(): INswagGeneratedType | null;
        getValueAccessorEntityDtoSignalToAutoResetForm?(): Signal<INswagGeneratedType | null | undefined>;
    },
    currentDtoValue: unknown
): INswagGeneratedType | null {
    return (
        instance.getValueAccessorEntityDto?.() ??
        (isDto(currentDtoValue) ? (currentDtoValue as INswagGeneratedType) : null) ??
        instance.getValueAccessorEntityDtoSignalToAutoResetForm?.()() ??
        null
    );
}

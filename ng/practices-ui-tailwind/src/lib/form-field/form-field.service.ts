import { ElementRef, inject } from '@angular/core';
import { FORM_FIELD, type FormField } from '@angular/forms/signals';
import { PuiFormFieldService } from '@nexplore/practices-ng-forms/signal-forms';

export {
    type FormFieldIconConfig,
    PuiFormFieldService as FormFieldService,
    type FormFieldStatus,
} from '@nexplore/practices-ng-forms/signal-forms';

/**
 * Connects the Signal Forms `[formField]` binding of the current element with the closest form field service, so the
 * form field (label, required marker, errors, disabled and readonly display) reads the state of that field.
 *
 * Call it in the injection context of a directive or component on the element that carries `[formField]`, e.g. in a
 * custom `FormValueControl` that should show its field state in a `pui-form-field`.
 * Without a `[formField]` binding or a form field service it does nothing.
 *
 * @param element The element that is focused and observed by the form field (defaults to the current element).
 * @returns The `[formField]` directive, or `null` without one.
 */
export function connectFormField(element?: HTMLElement): FormField<unknown> | null {
    const formField = inject(FORM_FIELD, { self: true, optional: true });
    const service = inject(PuiFormFieldService, { optional: true });
    if (formField && service) {
        service.registerFormField(formField, element ?? inject<ElementRef<HTMLElement>>(ElementRef).nativeElement);
    }
    return formField;
}

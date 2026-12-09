import { ValidationErrors } from '@angular/forms';

/** A validation message: the translation key and its parameters. */
export interface PuiValidationMessage {
    key: string;
    param: unknown;
}

/** Maps validation errors to the translation keys `Messages.Validation_<ErrorKey>` with the error as parameter. */
export function toValidationMessages(errors: ValidationErrors | null | undefined): PuiValidationMessage[] {
    return Object.entries(errors ?? {}).map(([key, param]) => ({
        key: `Messages.Validation_${key.charAt(0).toUpperCase()}${key.slice(1)}`,
        param,
    }));
}

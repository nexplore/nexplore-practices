import type { ValidationError } from '@angular/forms/signals';
import { toValidationErrors } from '@nexplore/practices-ng-forms/signal-forms';
import type { PuiLabelParams } from '../labels/labels';

/** A validation message: the translation key and its parameters, or the message of the error itself. */
export interface PuiValidationMessage {
    key: string;
    param: PuiLabelParams | undefined;
    /** The message of the Signal Forms error, if it has one. It is shown instead of the translated key. */
    message?: string;
}

function isLabelParams(value: unknown): value is PuiLabelParams {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Maps Signal Forms errors to the translation keys `Messages.Validation_<ErrorKey>` with the error details as parameter
 * (e.g. `required` → `Messages.Validation_Required`, `minLength` → `Messages.Validation_Minlength` with
 * `{ requiredLength, actualLength }`). An error with a `message` shows that message.
 *
 * @param errors The errors of the field.
 * @param value The value of the field (used for the `actual...` details).
 */
export function toValidationMessages(
    errors: readonly ValidationError[] | null | undefined,
    value?: unknown,
): PuiValidationMessage[] {
    if (!errors?.length) {
        return [];
    }
    const messages = new Map(
        errors.filter((error) => !!error.message).map((error) => [error.kind.toLowerCase(), error.message]),
    );
    return Object.entries(toValidationErrors(errors, value) ?? {}).map(([key, param]) => ({
        key: `Messages.Validation_${key.charAt(0).toUpperCase()}${key.slice(1)}`,
        param: isLabelParams(param) ? param : undefined,
        message: messages.get(key.toLowerCase()),
    }));
}

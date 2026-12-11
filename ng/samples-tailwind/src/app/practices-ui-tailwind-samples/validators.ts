import { resource } from '@angular/core';
import { validateAsync, type SchemaPath } from '@angular/forms/signals';

/**
 * Sample async validation: the value is checked on the "server" for 2 seconds and is only valid if it is "bob"
 * (with `allowEmpty`, an empty value is valid as well). Otherwise the field gets a `notBob` error.
 */
export function validateBob<TValue>(path: SchemaPath<TValue>, options: { allowEmpty?: boolean } = {}) {
    validateAsync(path, {
        params: ({ value }) => ({ value: value() }),
        factory: (params) =>
            resource({
                params,
                loader: ({ params: { value } }) =>
                    new Promise<boolean>((resolve) =>
                        setTimeout(() => resolve(value === 'bob' || (!!options.allowEmpty && !value)), 2000),
                    ),
            }),
        onSuccess: (valid) => (valid ? undefined : { kind: 'notBob' }),
        onError: () => undefined,
    });
}

import { resource } from '@angular/core';
import { validateAsync, type SchemaPath } from '@angular/forms/signals';

/** Simulates checking a choice against a server response. */
export function validateChoice<TValue>(path: SchemaPath<TValue>, expected: NoInfer<TValue>, errorKind: string) {
    validateAsync(path, {
        params: ({ value }) => ({ value: value() }),
        factory: (params) =>
            resource({
                params,
                loader: ({ params: { value } }) =>
                    new Promise<boolean>((resolve) => setTimeout(() => resolve(value === expected), 2000)),
            }),
        onSuccess: (valid) => (valid ? undefined : { kind: errorKind }),
        onError: () => undefined,
    });
}

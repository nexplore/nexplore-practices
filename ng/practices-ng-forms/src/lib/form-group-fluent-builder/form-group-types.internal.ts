import type { AbstractControl, FormControl, FormGroup } from '@angular/forms';

export type FormControls<
    TControls extends {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: constraint of a type used by exported types, see #161
        [K in keyof TControls]: AbstractControl<any, any>;
    },
> = {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: part of the exported FormGroupValueWithSignals type, see #161
    [K in keyof TControls]: AbstractControl<any, any>;
};

export type FormControlsOfGroup<TFormGroup extends FormGroup> = {
    [K in keyof TFormGroup['controls']]: TFormGroup['controls'][K];
};
//
// export type FormControlsOfValues<TValues extends Record<string, any>> = {
//     [K in keyof TValues]: AbstractControl<TValues[K], TValues[K]>;
// };

export type FormControlsOfValues<TValues> =
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: part of exported form group types; Record<string, unknown> would not match interfaces and classes, see #161
    TValues extends Record<string, any>
        ? {
              [K in keyof TValues]-?: FormControl<TValues[K]>;
          }
        : never;

export type AllPropsAMustBeInB<A, B> = keyof A extends keyof B ? A : never;

import { inject } from '@angular/core';
import { AbstractControl, AsyncValidatorFn, ValidatorFn, Validators } from '@angular/forms';
import { asapScheduler, combineLatest, distinctUntilChanged, map, observeOn, of, skipWhile } from 'rxjs';
import { PuiFormFieldService } from './form-field.service';
import { PuiReadonlyDirective } from './readonly.directive';

export const removeValidatorsOnReadonlyFieldsBehavior =
    (validatorsToPreserve: Array<ValidatorFn | AsyncValidatorFn> = [Validators.required, Validators.requiredTrue]) =>
    (formFieldService: PuiFormFieldService) => {
        const readonlyDirective = inject(PuiReadonlyDirective, { optional: true });
        let _cachedValidators: ValidatorFn[] = [];
        let _cachedAsyncValidators: AsyncValidatorFn[] = [];
        /** The control the cached validators were removed from. */
        let _cachedControl: AbstractControl | null = null;

        /**
         * Caches the current validators (both sync and async) of the control and removes them.
         */
        const cacheAndRemoveValidators = (control: AbstractControl | null): void => {
            if (control) {
                _cachedControl = control;

                (validatorsToPreserve ?? []).forEach((validator) => {
                    if (control.hasValidator(validator as ValidatorFn)) {
                        _cachedValidators.push(validator as ValidatorFn);
                        control.removeValidators(validator as ValidatorFn);
                    }
                    if (control.hasAsyncValidator(validator as AsyncValidatorFn)) {
                        _cachedAsyncValidators.push(validator as AsyncValidatorFn);
                        control.removeAsyncValidators(validator as AsyncValidatorFn);
                    }
                });

                if (control.validator) {
                    _cachedValidators.push(control.validator);
                }

                if (control.asyncValidator) {
                    _cachedAsyncValidators.push(control.asyncValidator);
                }

                control.clearValidators();
                control.clearAsyncValidators();
                control.updateValueAndValidity();
            }
        };

        /**
         * Reapplies previously cached validators (both sync and async) to the control they were removed from.
         */
        const reapplyCachedValidators = (): void => {
            const control = _cachedControl;
            if (control) {
                control.setValidators(_cachedValidators);
                control.setAsyncValidators(_cachedAsyncValidators);
                control.updateValueAndValidity();
            }

            _cachedValidators = [];
            _cachedAsyncValidators = [];
            _cachedControl = null;
        };

        return combineLatest([
            // The readonly input is set during change detection. Changing the validators right away would change the
            // validity of the form after bindings to it were already checked (NG0100), so apply it after change detection.
            (readonlyDirective?.isReadonly$ ?? of(false)).pipe(observeOn(asapScheduler)),
            formFieldService.ngControl$,
            formFieldService.status$,
        ])
            .pipe(
                // The NgControl stays the same when it is bound to another form control (e.g. after the FormGroup was replaced),
                // so the bound control has to be taken at the time of the emission.
                map(([isReadonly, ngControl, state]) => [isReadonly, ngControl.control, state] as const),
                skipWhile(([isReadonly]) => !isReadonly),
                distinctUntilChanged(
                    ([prevIsReadonly, prevControl, prevState], [isReadonly, control, state]) =>
                        prevControl === control &&
                        prevIsReadonly === isReadonly &&
                        (isReadonly === false || prevState === state)
                ) // only emit if isReadonly or the bound control changes, or if isReadonly is true and the state changes.
            )
            .subscribe(([isReadonly, control]) => {
                if (_cachedControl != null && _cachedControl !== control) {
                    // The field is bound to another control now, give the previous one its validators back.
                    reapplyCachedValidators();
                }

                if (isReadonly) {
                    cacheAndRemoveValidators(control);
                } else {
                    reapplyCachedValidators();
                }
            });
    };

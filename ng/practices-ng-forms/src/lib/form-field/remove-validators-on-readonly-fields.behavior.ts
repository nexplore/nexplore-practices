import { inject } from '@angular/core';
import type { AbstractControl, AsyncValidatorFn, ValidatorFn } from '@angular/forms';
import { Validators } from '@angular/forms';
import { asapScheduler, combineLatest, distinctUntilChanged, map, observeOn, of, skipWhile } from 'rxjs';
import type { PuiFormFieldService } from './form-field.service';
import { PuiReadonlyDirective } from './readonly.directive';

/**
 * Removes the validators of a form field while it is readonly (`PuiReadonlyDirective`), so a readonly field doesn't make
 * the form invalid, and puts them back when the field is editable again.
 *
 * @param validatorsToPreserve Validators (sync or async) that keep their identity: they are removed while readonly as well,
 * but put back as the same functions, so e.g. `hasValidator(Validators.required)` is `true` again afterwards.
 * Passing an own list replaces the default `[Validators.required, Validators.requiredTrue]`.
 *
 * All other validators are put back as **one** composed validator (the former `control.validator`, and
 * `control.asyncValidator` for the async ones). After readonly → editable, e.g. `hasValidator(maxLength)` returns `false`
 * and `removeValidators(maxLength)` does nothing; they still validate.
 */
export const removeValidatorsOnReadonlyFieldsBehavior =
    (validatorsToPreserve: Array<ValidatorFn | AsyncValidatorFn> = [Validators.required, Validators.requiredTrue]) =>
    (formFieldService: PuiFormFieldService) => {
        const readonlyDirective = inject(PuiReadonlyDirective, { optional: true });
        // Sync and async validators cannot be told apart at runtime, so each one is looked up in both lists of the control.
        const validatorsToLookUp = (validatorsToPreserve ?? []) as Array<ValidatorFn & AsyncValidatorFn>;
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

                validatorsToLookUp.forEach((validator) => {
                    if (control.hasValidator(validator)) {
                        _cachedValidators.push(validator);
                        control.removeValidators(validator);
                    }
                    if (control.hasAsyncValidator(validator)) {
                        _cachedAsyncValidators.push(validator);
                        control.removeAsyncValidators(validator);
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

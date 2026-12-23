import { DecimalPipe } from '@angular/common';
import { afterEveryRender, DestroyRef, EventEmitter, inject, Injectable, OnDestroy, Type } from '@angular/core';
import { AbstractControl, NgControl, PristineChangeEvent, TouchedChangeEvent } from '@angular/forms';
import {
    asapScheduler,
    BehaviorSubject,
    combineLatest,
    combineLatestWith,
    defer,
    delay,
    distinctUntilChanged,
    EMPTY,
    filter,
    fromEvent,
    isObservable,
    map,
    merge,
    Observable,
    observeOn,
    of,
    shareReplay,
    startWith,
    switchMap,
} from 'rxjs';
import { FORM_FIELD_CONFIG_DEFAULTS } from './form-field.provider';
import { PUI_FORM_FIELD_CONFIG, PuiFormFieldConfig } from './pui-form-field.config';

let nextUniqueId = 0;

/** The touched state of the control, starting with the current one. */
function touchedOf(ngControl: NgControl): Observable<boolean> {
    return (
        ngControl.control?.events.pipe(
            filter((event) => event instanceof TouchedChangeEvent),
            map((event) => event.touched),
            startWith(!!ngControl.touched)
        ) ?? of(!!ngControl.touched)
    );
}

export type FormFieldStatus = 'VALID' | 'INVALID' | 'DISABLED' | 'PENDING' | 'NONE';

export interface FormFieldIconConfig {
    /**
     * The type of the component to be instantiated
     */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: accepts every component class, see #161
    component: Type<any>;

    /**
     * When true, the icon will fill the whole height of the form-field
     */
    fill?: boolean;

    /**
     * When true, the icon background/fill color will be inverted
     */
    invert?: boolean;

    /**
     * Set a custom css class
     */
    className?: string;

    /**
     * When true, the icon will appear clickable (and emits iconClick event)
     */
    clickable?: boolean;

    /**
     * When true, the icon will only be displayed if the form field is valid
     */
    showOnlyIfValid?: boolean;

    /** Alternative title text for icon */
    title?: string;
}

export interface FormFieldOverlayTextConfig {
    /**
     * The text to be displayed
     */
    text?: string;

    /**
     * If `true` renders the text as focused
     */
    isFocused?: boolean;
}

@Injectable()
export class PuiFormFieldService implements OnDestroy {
    private readonly _decimalPipe = inject(DecimalPipe);

    public readonly config =
        inject<PuiFormFieldConfig>(PUI_FORM_FIELD_CONFIG, { optional: true }) ?? FORM_FIELD_CONFIG_DEFAULTS;

    private readonly _ngControlSubject = new BehaviorSubject<NgControl | null>(null);
    /** The form control the registered `NgControl` was bound to at the last render. */
    private readonly _boundControlSubject = new BehaviorSubject<AbstractControl | null>(null);
    private readonly _elementSubject = new BehaviorSubject<HTMLElement | null>(null);
    private readonly _valueChanges$ = defer(() => this._boundNgControl$).pipe(
        switchMap((ngControl) => ngControl.valueChanges ?? EMPTY)
    );
    private readonly _statusChanges$ = defer(() => this._boundNgControl$).pipe(
        switchMap((ngControl) => ngControl.statusChanges ?? EMPTY)
    );
    private readonly _idSubject = new BehaviorSubject<string>(`pui-form-field-${nextUniqueId++}`);
    private readonly _loadingSubject = new BehaviorSubject<boolean>(false);
    private readonly _iconSubject = new BehaviorSubject<FormFieldIconConfig | null>(null);
    private readonly _clearableSubject = new BehaviorSubject<boolean>(false);
    private readonly _overlayTextSubject = new BehaviorSubject<FormFieldOverlayTextConfig | null>(null);
    private readonly _iconClickEmitter = new EventEmitter<MouseEvent>();
    private readonly _clearEmitter = new EventEmitter<void>();
    private readonly _ariaDescriptionSubject = new BehaviorSubject<string | null>(null);
    private readonly _elementPlaceholderSubject = new BehaviorSubject<string | null>(null);
    private readonly _focusedPlaceholderSubject = new BehaviorSubject<string | null>(null);
    private readonly _labelAsPlaceholderSubject = new BehaviorSubject<string | null>(null);
    /** Number of controls that currently require the label to be always visible. */
    private readonly _labelAlwaysVisibleRequestsSubject = new BehaviorSubject<number>(0);

    public readonly ngControl$ = this._ngControlSubject.pipe(
        filter((ngControl) => ngControl != null),
        delay(0) // this delay is needed to prevent issues with initial binding
    );

    /**
     * Emits the registered `NgControl` again whenever it is bound to another form control,
     * e.g. after the `FormGroup` of a `[formGroup]` was replaced. The `NgControl` instance stays the same in this case,
     * so streams that subscribe to the control (value, status, ...) have to subscribe again.
     *
     * The re-emission is deferred, so subscribers (e.g. the readonly behavior, which changes validators) never change
     * bindings during change detection that were already checked (NG0100).
     *
     * Limitation: a swap is noticed after the next render of the application. E.g. `FormGroup.setControl()` outside
     * of change detection is picked up with the next change detection run.
     */
    private readonly _boundNgControl$ = this.ngControl$.pipe(
        switchMap((ngControl) =>
            this._boundControlSubject.pipe(
                observeOn(asapScheduler),
                startWith(undefined),
                map(() => ngControl.control),
                distinctUntilChanged(),
                map(() => ngControl)
            )
        )
    );

    public readonly value$ = merge(this._valueChanges$, this._boundNgControl$.pipe(map((control) => control.value)));

    public readonly readonlyValue$ = this._boundNgControl$.pipe(
        switchMap(
            (control) =>
                control.valueChanges?.pipe(
                    startWith(control.value),
                    switchMap(() => {
                        const res = this._readOnlyValueFunction(control);

                        if (isObservable(res)) {
                            return res;
                        } else {
                            return of(res);
                        }
                    })
                ) ?? EMPTY
        )
    );

    public readonly status$ = merge(
        this._statusChanges$,
        this._boundNgControl$.pipe(map((control) => control.status))
    ).pipe(map((s) => s as FormFieldStatus));

    public readonly dirty$ = this._boundNgControl$.pipe(
        switchMap(
            (ngControl) =>
                ngControl.control?.events.pipe(
                    filter((event) => event instanceof PristineChangeEvent),
                    map((event) => !event.pristine),
                    startWith(!!ngControl.dirty)
                ) ?? EMPTY
        )
    );

    public readonly touched$ = this._boundNgControl$.pipe(switchMap((ngControl) => touchedOf(ngControl)));

    /**
     * Emits whether the field is shown as invalid, with every status change of the control (so `errors$` follows
     * changed errors), and, with `hideInvalidIfUntouched`, when the control is marked as touched or untouched.
     */
    public readonly displayAsInvalid$ = this._boundNgControl$.pipe(
        // Per bound control, so the status and the touched state are never taken from different controls after a swap.
        switchMap((ngControl) => {
            const hideInvalidIfUntouched = this.config?.hideInvalidIfUntouched ?? false;
            // The touched state is read from the control, since it can change without an event (`emitEvent: false`).
            // Its events only trigger the evaluation.
            return combineLatest([
                merge(of(ngControl.status), ngControl.statusChanges ?? EMPTY),
                hideInvalidIfUntouched ? touchedOf(ngControl) : of(true),
            ]).pipe(map(([status]) => status === 'INVALID' && (!hideInvalidIfUntouched || !!ngControl.touched)));
        }),
        startWith(false)
    );

    public readonly isRequired$ = this._boundNgControl$.pipe(
        switchMap((ngControl) =>
            this.status$.pipe(
                map(
                    (_) =>
                        !(this.config.shouldShowOptionalFlagFn ?? FORM_FIELD_CONFIG_DEFAULTS.shouldShowOptionalFlagFn)(
                            ngControl
                        )
                )
            )
        )
    );

    public readonly errors$ = combineLatest([this._boundNgControl$, this.displayAsInvalid$]).pipe(
        map(([ngControl, displayAsInvalid]) => {
            if (!displayAsInvalid) {
                return null;
            }

            return ngControl.errors;
        })
    );

    public readonly ariaDescription$ = this._ariaDescriptionSubject.asObservable();

    /** The placeholder as defined on the form field control */
    public readonly elementPlaceholder$ = this._elementPlaceholderSubject.asObservable();

    /** Represents the label of the field */
    public readonly labelAsPlaceholder$ = this._labelAsPlaceholderSubject.asObservable();

    /**
     * Emits `true` if the control requires the label to be always visible above the field,
     * e.g. because the control shows its own text in the field (like the file input).
     */
    public readonly labelAlwaysVisible$ = this._labelAlwaysVisibleRequestsSubject.pipe(
        map((requests) => requests > 0),
        distinctUntilChanged()
    );

    /** A control-specific placeholder that should only be visible when focused (Used by directives such as date-input) */
    public readonly focusedPlaceholder$ = this._focusedPlaceholderSubject.asObservable();

    /** The actual placeholder that should be displayed, switches between label and specified placeholders depending on the control state  */
    public readonly placeholder$ = combineLatest([
        this.labelAsPlaceholder$,
        this.elementPlaceholder$,
        this.focusedPlaceholder$,
        this._elementSubject,
    ]).pipe(
        switchMap(([label, elementPlaceholder, focusedPlaceholder, element]) => {
            if (!element) {
                // Initial fallback
                return of(label || elementPlaceholder);
            }

            const focus$ = fromEvent(element, 'focus');
            const blur$ = fromEvent(element, 'blur');

            // Displays the label as placeholder, until focused, then switches to actual placeholder (if defined)
            return merge(
                of(label || elementPlaceholder),
                focus$.pipe(
                    // When focused, display the current placeholder.
                    map(() =>
                        elementPlaceholder && elementPlaceholder !== label
                            ? elementPlaceholder
                            : focusedPlaceholder || elementPlaceholder || label
                    )
                ),
                blur$.pipe(
                    // When blurred, display the label text if available.
                    map(() => label || elementPlaceholder || '')
                )
            );
        }),
        // the " " whitespace string fallback is a workaround, so the placeholder-shown style applies properly.
        map((placeholder) => placeholder || ' '),
        shareReplay({ refCount: true, bufferSize: 1 })
    );

    public readonly invalid$ = this.status$.pipe(map((status) => status === 'INVALID'));

    public readonly disabled$ = this.status$.pipe(map((status) => status === 'DISABLED'));
    public readonly pending$ = this.status$.pipe(
        combineLatestWith(this.loading$),
        map(([status, loading]) => status === 'PENDING' || loading === true)
    );
    public readonly errorsTranslationKeys$ = this.errors$.pipe(
        map((errors) => this.config.mapErrorsToTranslationParamsFn(errors))
    );

    public readonly element$ = this._elementSubject.asObservable();

    constructor() {
        // The form control behind the NgControl can change without an event, e.g. when a new FormGroup is bound to
        // [formGroup]. The forms directives rebind it during change detection, so check it after every render.
        afterEveryRender(() => {
            const control = this._ngControlSubject.value?.control ?? null;
            if (control !== this._boundControlSubject.value) {
                this._boundControlSubject.next(control);
            }
        });

        if (this.config?.behaviors) {
            const destroyRef = inject(DestroyRef);
            for (const behavior of this.config.behaviors) {
                const subscription = behavior(this);
                if (subscription) {
                    destroyRef.onDestroy(() => subscription.unsubscribe());
                }
            }
        }
    }

    public getElementPlaceholder() {
        return this._elementPlaceholderSubject.value;
    }

    /** Set the user defined placeholder */
    public setElementPlaceholder(value: string) {
        this._elementPlaceholderSubject.next(value);
    }

    public getFocusedPlaceholder() {
        return this._focusedPlaceholderSubject.value;
    }

    /**
     * Set a placeholder as a fallback, displayed as long as the field itself has no custom placeholder.
     * This placeholder will only be displayed when focused.
     */
    public setFocusedPlaceholder(value: string) {
        this._focusedPlaceholderSubject.next(value);
    }

    /**
     * Returns the text for the current label, only if it is not always visible.
     */
    public getLabelAsPlaceholder() {
        return this._labelAsPlaceholderSubject.value;
    }

    /**
     * Notifies the field of the current label, so it can for example be displayed as a placeholder.
     **/
    public setLabelAsPlaceholder(value: string) {
        this._labelAsPlaceholderSubject.next(value);
    }

    /**
     * Requires the label to be always visible above the field, regardless of its `alwaysVisible` setting,
     * until the returned function is called.
     * Used by controls that show their own text in the field, so the label cannot be displayed as a placeholder.
     * Each control releases only its own request, so it does not matter in which order controls are created and destroyed.
     */
    public requireLabelAlwaysVisible(): () => void {
        this._labelAlwaysVisibleRequestsSubject.next(this._labelAlwaysVisibleRequestsSubject.value + 1);

        let released = false;
        return () => {
            if (!released) {
                released = true;
                this._labelAlwaysVisibleRequestsSubject.next(this._labelAlwaysVisibleRequestsSubject.value - 1);
            }
        };
    }

    public registerNgControl(ngControl: NgControl, element: HTMLElement) {
        this._ngControlSubject.next(ngControl);
        this._elementSubject.next(element);

        // This is a hack to fix the initial pending state: https://github.com/angular/angular/issues/41519
        // Potential cause of future problems...
        setTimeout(() => {
            if (ngControl.status === 'PENDING') {
                ngControl.control?.updateValueAndValidity();
            }
        });
    }

    private _readOnlyValueFunction: (control?: NgControl) => undefined | string | Observable<string> = (
        control?: NgControl
    ) => {
        switch (typeof control?.value) {
            case 'number':
                return this._decimalPipe.transform(control.value);
            case 'object':
                if (control.value instanceof File) {
                    return control.value.name;
                }

                return control.value;
            case 'string':
            default:
                return control?.value;
        }
    };

    public setReadonlyValueFunction(functionReference: () => string | Observable<string>) {
        this._readOnlyValueFunction = functionReference;
    }

    public setAriaDescription(description: string) {
        this._ariaDescriptionSubject.next(description);
    }

    public get id$() {
        return this._idSubject.asObservable();
    }

    public setId(value: string) {
        this._idSubject.next(value);
    }

    public get loading$() {
        return this._loadingSubject.asObservable();
    }

    public setLoading(value: boolean) {
        this._loadingSubject.next(value);
    }

    public get icon$() {
        return this._iconSubject.asObservable();
    }

    public setIcon(value: FormFieldIconConfig) {
        this._iconSubject.next(value);
    }

    public get clearable$() {
        return this._clearableSubject.asObservable();
    }

    public setClearable(value: boolean) {
        this._clearableSubject.next(value);
    }

    public updateIcon(value: Partial<FormFieldIconConfig>) {
        // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- the partial update is merged into the complete current config
        this._iconSubject.next({ ...this._iconSubject.value, ...value } as FormFieldIconConfig);
    }

    public get iconClick$() {
        return this._iconClickEmitter.asObservable();
    }

    public emitIconClick(event: MouseEvent) {
        this._iconClickEmitter.emit(event);
    }

    public get clear$() {
        return this._clearEmitter.asObservable();
    }

    public emitClear() {
        this._clearEmitter.emit();
    }

    public get overlayText$() {
        return this._overlayTextSubject.asObservable();
    }

    /**
     * Allows to display a text to be overlayed over the existing field using absolute positioning.
     *
     * An example where this is useful, is the file-input, which hides the actual underlying input field and renders the selected value on top.
     **/
    public setOverlayText(value: FormFieldOverlayTextConfig) {
        this._overlayTextSubject.next(value);
    }

    /**
     * Allows to update the overlay text values without overwriting the existing values.
     *
     * An example where this is useful, is the file-input, which updates the text when the file changes or when the input is focused.
     **/
    public updateOverlayText(value: Partial<FormFieldOverlayTextConfig>) {
        this._overlayTextSubject.next({ ...this._overlayTextSubject.value, ...value });
    }

    public ngOnDestroy(): void {
        this._ngControlSubject.complete();
        this._boundControlSubject.complete();
        this._idSubject.complete();
        this._loadingSubject.complete();
        this._iconSubject.complete();
        this._overlayTextSubject.complete();
        this._elementPlaceholderSubject.complete();
        this._labelAsPlaceholderSubject.complete();
        this._labelAlwaysVisibleRequestsSubject.complete();
        this._focusedPlaceholderSubject.complete();
    }

    public markAsTouched() {
        const ngControl = this._ngControlSubject.getValue();

        if (ngControl?.control) {
            ngControl.control.markAsTouched();
            ngControl.control.updateValueAndValidity();
        }
    }
}

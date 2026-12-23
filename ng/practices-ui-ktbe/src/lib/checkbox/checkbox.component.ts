import { AsyncPipe, NgClass } from '@angular/common';
import {
    AfterViewInit,
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    forwardRef,
    Inject,
    Injector,
    Input,
    OnDestroy,
    Optional,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, NgControl } from '@angular/forms';
import { PuiFormFieldDirective, PuiFormFieldService, PuiReadonlyDirective } from '@nexplore/practices-ng-forms';
import { DestroyService } from '@nexplore/practices-ui';
import { TranslatePipe } from '@ngx-translate/core';
import { BehaviorSubject, combineLatest, map, Observable, of, shareReplay, startWith } from 'rxjs';
import { FormFieldStatus } from '../form-field/form-field.service';
import { FORM_CONFIG, FormConfig } from '../form/form.config';
import { PuibeReadonlyLabelValueComponent } from '../readonly-label-value/readonly-label-value.component';
import { getElementFormStates$ } from '../util/form.utils';
// eslint-disable-next-line import-x/no-cycle -- Angular parent/child pattern: the checkbox injects its group, the group registers its checkboxes at runtime.
import { PuibeCheckboxGroupComponent } from './checkbox-group.component';

let nextUniqueId = 0;

@Component({
    standalone: true,
    selector: 'puibe-checkbox',
    templateUrl: './checkbox.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgClass, AsyncPipe, TranslatePipe, PuibeReadonlyLabelValueComponent],
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            multi: true,
            useExisting: forwardRef(() => PuibeCheckboxComponent),
        },
        DestroyService,
    ],
    hostDirectives: [PuiFormFieldDirective],
})
export class PuibeCheckboxComponent implements ControlValueAccessor, AfterViewInit, OnDestroy {
    private _ngControlSubject = new BehaviorSubject<NgControl>(null);
    private _onChange: (value: unknown) => void = null;

    public readonly id = 'puibe-checkbox-' + nextUniqueId++;

    @Input()
    public useSmallTextForReadonlyLabel: boolean | null = null;

    @Input()
    public label: string;

    /**
     * If true, the label will be aligned vertically to the start of the checkbox.
     */
    @Input()
    public alignLabelStart = false;

    @Input()
    public description: string;

    public readonly value$ = this._formFieldService.value$;
    public readonly checked$ = this.value$.pipe(map((value) => value === true));

    public readonly status$: Observable<FormFieldStatus> = this._formFieldService.status$;

    public readonly isRequired$ = this._formFieldService.isRequired$;

    public readonly touched$ = this._formFieldService.touched$;

    public readonly isReadonly$ = this._readonlyDirective?.isReadonly$ ?? of(false);

    public readonly invalid$ = this.status$.pipe(map((status) => status === 'INVALID'));

    public readonly displayAsInvalid$ = combineLatest([this.invalid$, this.touched$]).pipe(
        map(([invalid, touched]) => {
            const hideInvalidIfUntouched = this._config?.hideInvalidIfUntouched ?? false;
            const allowDisplayAsInvalid = hideInvalidIfUntouched ? touched : true;
            return invalid && allowDisplayAsInvalid;
        }),
        startWith(false)
    );

    public readonly pending$ = this.status$.pipe(map((status) => status === 'PENDING'));

    public readonly disabled$ = this.status$.pipe(map((status) => status === 'DISABLED'));

    // displayAsInvalid$ emits on every status change of the currently bound control (status$ follows a swapped control),
    // which is exactly when its errors can change.
    public readonly errors$ = this.displayAsInvalid$.pipe(
        map((displayAsInvalid) => {
            const errors = this._ngControlSubject.value?.control?.errors;
            if (!displayAsInvalid || errors == null) {
                return [];
            }

            return Object.entries(errors)
                .map(([key, value]) => [this.capitalizeFirstLetter(key), value] as const)
                .map(([key, value]) => ({
                    key: `Messages.Validation_${key}`,
                    param: value,
                }));
        })
    );

    public readonly elementState$ = getElementFormStates$(this._elementRef.nativeElement).pipe(
        shareReplay({ refCount: true, bufferSize: 1 })
    );

    public readonly dirty$ = this.elementState$.pipe(map((state) => state.dirty));

    public isInGroup = false;
    public groupId = null;

    constructor(
        private readonly _injector: Injector,
        private readonly _elementRef: ElementRef<HTMLElement>,
        private readonly _formFieldService: PuiFormFieldService,
        @Optional() private readonly _parent: PuibeCheckboxGroupComponent,
        @Optional() @Inject(FORM_CONFIG) private readonly _config: FormConfig,
        @Optional() private readonly _destroy$: DestroyService,
        @Optional() private readonly _readonlyDirective: PuiReadonlyDirective
    ) {
        if (_parent != null) {
            this.isInGroup = true;
            this.groupId = _parent.id;

            _parent.registerChildCheckbox(this, _destroy$);
        }
    }

    public ngAfterViewInit(): void {
        const ngControl = this._injector.get(NgControl);
        this._formFieldService.registerNgControl(ngControl, this._elementRef.nativeElement);
        this._ngControlSubject.next(ngControl);

        // This is a hack to fix the initial pending state: https://github.com/angular/angular/issues/41519
        // Potential cause of future problems...
        setTimeout(() => {
            if (ngControl.status === 'PENDING') {
                ngControl.control.updateValueAndValidity();
            }
        });
    }

    public onChange() {
        if (this.isInGroup) {
            this._parent.markAsTouched();
        } else {
            this.markAsTouched();
        }

        const ngControl = this._ngControlSubject.getValue();
        if (ngControl != null && this._onChange != null) {
            this._onChange(!ngControl.value);
        }
    }

    /** Marks the control as touched when the checkbox loses the focus, like the value accessors of Angular do for an input. */
    public onBlur() {
        this._onTouched();
    }

    public markAsTouched() {
        const ngControl = this._ngControlSubject.getValue();

        if (ngControl) {
            ngControl.control.markAsTouched();
            ngControl.control.updateValueAndValidity();

            if (!ngControl.touched) {
                if (this._onTouched) {
                    this._onTouched();
                }
            }
        }
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: ControlValueAccessor method signature, see #161
    public writeValue(_: any): void {}

    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: ControlValueAccessor method signature, see #161
    public registerOnChange(onChange: (value: any) => void): void {
        this._onChange = onChange;
    }

    private _onTouched = () => {};

    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: ControlValueAccessor method signature, see #161
    public registerOnTouched(onTouched: any): void {
        this._onTouched = onTouched;
    }

    public ngOnDestroy(): void {
        this._ngControlSubject.complete();
    }

    private capitalizeFirstLetter(value: string) {
        return value.charAt(0).toUpperCase() + value.slice(1);
    }
}

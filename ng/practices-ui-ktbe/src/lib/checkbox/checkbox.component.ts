import { AsyncPipe, NgClass } from '@angular/common';
import {
    AfterViewInit,
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    forwardRef,
    HostBinding,
    Inject,
    Injector,
    Input,
    OnDestroy,
    Optional,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, NgControl } from '@angular/forms';
import { PuiFormFieldDirective, PuiFormFieldService } from '@nexplore/practices-ng-forms';
import { DestroyService } from '@nexplore/practices-ui';
import { TranslateModule } from '@ngx-translate/core';
import { BehaviorSubject, combineLatest, map, Observable, of, shareReplay, startWith } from 'rxjs';
import { PuibeReadonlyDirective } from '../common/readonly.directive';
import { FormFieldStatus } from '../form-field/form-field.service';
import { FORM_CONFIG, FormConfig } from '../form/form.config';
import { PuibeReadonlyLabelValueComponent } from '../readonly-label-value/readonly-label-value.component';
import { getElementFormStates$ } from '../util/form.utils';
import { PuibeCheckboxGroupComponent } from './checkbox-group.component';

let nextUniqueId = 0;

@Component({
    standalone: true,
    selector: 'puibe-checkbox',
    templateUrl: './checkbox.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgClass, AsyncPipe, TranslateModule, PuibeReadonlyLabelValueComponent],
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
    private _onChange: (value: any) => void = null;

    readonly id = 'puibe-checkbox-' + nextUniqueId++;

    @Input()
    useSmallTextForReadonlyLabel: boolean | null = null;

    @Input()
    label: string;

    /**
     * If true, the label will be aligned vertically to the start of the checkbox.
     */
    @Input()
    alignLabelStart = false;

    @Input()
    description: string;

    /**
     * The title of the checkbox. It is set as `title` attribute of the host element and as `aria-label` of the native checkbox,
     * which is useful when the checkbox has no visible label (e.g. in a table row).
     */
    @HostBinding('attr.title')
    @Input()
    title: string;

    /**
     * If true, the checkbox is rendered without the extra space around it (no outer padding, no right margin and no space reserved for validation messages).
     */
    @Input()
    inline = false;

    /**
     * The tab index of the native checkbox.
     */
    @Input()
    tabIndex?: number | null;

    /**
     * The size of the checkbox in pixels. Defaults to the regular checkbox size.
     */
    @Input()
    size?: number | null;

    readonly value$ = this._formFieldService.value$;
    readonly checked$ = this.value$.pipe(map((value) => value === true));

    readonly status$: Observable<FormFieldStatus> = this._formFieldService.status$;

    readonly isRequired$ = this._formFieldService.isRequired$;

    readonly touched$ = this._formFieldService.touched$;

    readonly isReadonly$ = this._readonlyDirective?.isReadonly$ ?? of(false);

    readonly invalid$ = this.status$.pipe(map((status) => status === 'INVALID'));

    readonly displayAsInvalid$ = combineLatest([this.invalid$, this.touched$]).pipe(
        map(([invalid, touched]) => {
            const hideInvalidIfUntouched = this._config?.hideInvalidIfUntouched ?? false;
            const allowDisplayAsInvalid = hideInvalidIfUntouched ? touched : true;
            return invalid && allowDisplayAsInvalid;
        }),
        startWith(false)
    );

    readonly pending$ = this.status$.pipe(map((status) => status === 'PENDING'));

    readonly disabled$ = this.status$.pipe(map((status) => status === 'DISABLED'));

    // displayAsInvalid$ emits on every status change of the currently bound control (status$ follows a swapped control),
    // which is exactly when its errors can change.
    readonly errors$ = this.displayAsInvalid$.pipe(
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

    readonly elementState$ = getElementFormStates$(this._elementRef.nativeElement).pipe(
        shareReplay({ refCount: true, bufferSize: 1 })
    );

    readonly dirty$ = this.elementState$.pipe(map((state) => state.dirty));

    isInGroup = false;
    groupId = null;

    constructor(
        private readonly _injector: Injector,
        private readonly _elementRef: ElementRef<HTMLElement>,
        private readonly _formFieldService: PuiFormFieldService,
        @Optional() private readonly _parent: PuibeCheckboxGroupComponent,
        @Optional() @Inject(FORM_CONFIG) private readonly _config: FormConfig,
        @Optional() private readonly _destroy$: DestroyService,
        @Optional() private readonly _readonlyDirective: PuibeReadonlyDirective
    ) {
        if (_parent != null) {
            this.isInGroup = true;
            this.groupId = _parent.id;

            _parent.registerChildCheckbox(this, _destroy$);
        }
    }

    ngAfterViewInit(): void {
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

    onChange() {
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
    onBlur() {
        this._onTouched();
    }

    markAsTouched() {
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

    writeValue(_: any): void {}

    registerOnChange(onChange: (value: any) => void): void {
        this._onChange = onChange;
    }

    private _onTouched = () => {};

    registerOnTouched(onTouched: any): void {
        this._onTouched = onTouched;
    }

    ngOnDestroy(): void {
        this._ngControlSubject.complete();
    }

    private capitalizeFirstLetter(value: string) {
        return value.charAt(0).toUpperCase() + value.slice(1);
    }
}

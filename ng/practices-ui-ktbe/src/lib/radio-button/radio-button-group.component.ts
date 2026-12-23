import { AsyncPipe, NgClass } from '@angular/common';
import {
    AfterViewInit,
    ChangeDetectionStrategy,
    Component,
    ContentChildren,
    ElementRef,
    forwardRef,
    Injector,
    Input,
    Optional,
    QueryList,
    ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, NgControl } from '@angular/forms';
import { PuiFormFieldDirective, PuiFormFieldService, PuiReadonlyDirective } from '@nexplore/practices-ng-forms';
import { DestroyService } from '@nexplore/practices-ui';
import { TranslatePipe } from '@ngx-translate/core';
import { combineLatestWith, map, of, skip, takeUntil } from 'rxjs';
import { PuibeIconInvalidComponent } from '../icons/icon-invalid.component';
import { PuibeIconSpinnerComponent } from '../icons/icon-spinner.component';
import { PuibeReadonlyLabelValueComponent } from '../readonly-label-value/readonly-label-value.component';
import { RadioButtonGroupService } from './radio-button-group.service';
import { PuibeRadioButtonComponent } from './radio-button.component';

@Component({
    standalone: true,
    selector: 'puibe-radio-button-group',
    templateUrl: './radio-button-group.component.html',
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        NgClass,
        PuibeIconInvalidComponent,
        AsyncPipe,
        TranslatePipe,
        PuibeIconSpinnerComponent,
        PuibeReadonlyLabelValueComponent,
    ],
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            multi: true,
            useExisting: forwardRef(() => PuibeRadioButtonGroupComponent),
        },
        RadioButtonGroupService,
        DestroyService,
    ],
    hostDirectives: [PuiFormFieldDirective],
    styles: [
        `
            @reference '../../../tailwind.css';

            puibe-radio-button-group {
                @apply block;
            }
        `,
    ],
})
export class PuibeRadioButtonGroupComponent implements ControlValueAccessor, AfterViewInit {
    private _touched = false;

    @Input()
    public useSmallTextForReadonlyLabel: boolean | null = null;

    @Input()
    public set name(value: string) {
        this._radioButtonGroupService.setName(value);
    }

    @Input()
    public set hideOptional(value: boolean) {
        this._radioButtonGroupService.setHideOptional(value);
    }

    @Input()
    public legend: string;

    @Input()
    public isLegendSrOnly = false;

    @Input()
    public legendAsLabel = false;

    @Input()
    public hint: string;

    @Input()
    public displayInline = false;

    @Input()
    public gapVariant: 'default' | 'large' = 'default';

    @Input()
    public hideGroupBorder = false;

    @Input()
    public readonlyEmptyValuePlaceholder: string;

    @ContentChildren(PuibeRadioButtonComponent, { descendants: true })
    private radioButtons: QueryList<PuibeRadioButtonComponent>;

    public name$ = this._radioButtonGroupService.name$;

    public readonly labelOfSelectedRadio$ = this._radioButtonGroupService.value$.pipe(
        map((value) => this.radioButtons.find((item) => item.value === value)?.label)
    );

    // TODO: Rethink naming of all these observables. They are confusing in the sense that they are not affecting the underlying
    //       form-controls, but rather the visual representation of the control. E.g. `isOptional$` should be `displayAsOptional$`
    //       At the same time, the `invalid$` observable maybe deleted, since it is not used anywhere.
    public isOptional$ = this._radioButtonGroupService.isRequired$.pipe(
        combineLatestWith(this._radioButtonGroupService.hideOptional$),
        map(([isRequired, hideOptional]) => !isRequired && !hideOptional)
    );
    public readonly isReadonly$ = this._readonlyDirective?.isReadonly$ ?? of(false);

    public invalid$ = this._radioButtonGroupService.invalid$;
    public displayAsInvalid$ = this._radioButtonGroupService.displayAsInvalid$;
    public pending$ = this._radioButtonGroupService.pending$;

    public dirty$ = this._radioButtonGroupService.elementState$.pipe(map((state) => state.dirty));

    public errors$ = this._radioButtonGroupService.errors$.pipe(
        map((errors) => {
            if (errors == null) {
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

    constructor(
        private _radioButtonGroupService: RadioButtonGroupService,
        private _formFieldService: PuiFormFieldService,
        private _destroy$: DestroyService,
        private _injector: Injector,
        private _elementRef: ElementRef<HTMLElement>,
        @Optional() private readonly _readonlyDirective: PuiReadonlyDirective
    ) {}

    public ngAfterViewInit(): void {
        const ngControl = this._injector.get(NgControl);
        if (ngControl.control) {
            this._radioButtonGroupService.registerNgControl(ngControl, this._elementRef.nativeElement);
            this._formFieldService.registerNgControl(ngControl, this._elementRef.nativeElement);
        }

        this._radioButtonGroupService.value$
            .pipe(skip(1), takeUntil(this._destroy$))
            .subscribe((_) => this.markAsTouched());
    }

    public markAsTouched() {
        if (!this._touched) {
            if (this._onTouched) {
                this._onTouched();
            }
            this._touched = true;
        }
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: ControlValueAccessor method signature, see #161
    public writeValue(_: any): void {}

    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: ControlValueAccessor method signature, see #161
    public registerOnChange(onChange: (value: any) => void): void {
        this._radioButtonGroupService.registerOnChange(onChange);
    }

    private _onTouched = () => {};

    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: ControlValueAccessor method signature, see #161
    public registerOnTouched(onTouched: any): void {
        this._onTouched = onTouched;
    }

    private capitalizeFirstLetter(value: string) {
        return value.charAt(0).toUpperCase() + value.slice(1);
    }
}

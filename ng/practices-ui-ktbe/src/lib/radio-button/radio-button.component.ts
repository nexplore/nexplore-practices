import { AsyncPipe, NgClass } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { PuiFormFieldService } from '@nexplore/practices-ng-forms';
import { map } from 'rxjs';
import { PuibeTooltipButtonComponent } from '../tooltip/tooltip.component';
import { RadioButtonGroupService } from './radio-button-group.service';

let nextUniqueId = 0;

@Component({
    standalone: true,
    selector: 'puibe-radio-button',
    templateUrl: './radio-button.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgClass, ReactiveFormsModule, AsyncPipe, PuibeTooltipButtonComponent],
})
export class PuibeRadioButtonComponent {
    @Input()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: input type, see #161
    public value: any;

    @Input()
    public label: string;

    @Input()
    public description: string;

    @Input()
    public descriptionAsTooltip = false;

    public uniqueId = `radio-button-${nextUniqueId++}`;

    public name$ = this._radioButtonGroupService.name$;
    public checked$ = this._formFieldService.value$.pipe(
        map((v) => v != null && JSON.stringify(v) === JSON.stringify(this.value))
    );

    public isRequired$ = this._formFieldService.isRequired$;

    public invalid$ = this._formFieldService.invalid$;
    public displayAsInvalid$ = this._formFieldService.displayAsInvalid$;
    public disabled$ = this._formFieldService.disabled$;

    constructor(
        private _radioButtonGroupService: RadioButtonGroupService,
        private _formFieldService: PuiFormFieldService
    ) {}

    public markAsTouched() {
        this._formFieldService.markAsTouched();
    }

    public setValueInGroup() {
        this._radioButtonGroupService.setValue(this.value);
    }
}

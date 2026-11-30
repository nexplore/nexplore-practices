import { AsyncPipe, NgClass } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { PuiFormFieldService } from '@nexplore/practices-ng-forms';
import { map } from 'rxjs';
import { RadioButtonGroupService } from './radio-button-group.service';
import { PuiTooltipButtonComponent } from '../tooltip/tooltip.component';

let nextUniqueId = 0;

@Component({
    standalone: true,
    selector: 'pui-radio-button',
    templateUrl: './radio-button.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgClass, ReactiveFormsModule, AsyncPipe, PuiTooltipButtonComponent],
})
export class PuiRadioButtonComponent {
    private _radioButtonGroupService = inject(RadioButtonGroupService);
    private _formFieldService = inject(PuiFormFieldService);

    readonly value = input<any>();

    readonly label = input<string>();

    readonly description = input<string>();

    readonly descriptionAsTooltip = input(false);

    uniqueId = `radio-button-${nextUniqueId++}`;

    name$ = this._radioButtonGroupService.name$;
    checked$ = this._formFieldService.value$.pipe(
        map((v) => v != null && JSON.stringify(v) === JSON.stringify(this.value())),
    );

    isRequired$ = this._formFieldService.isRequired$;

    invalid$ = this._formFieldService.invalid$;
    displayAsInvalid$ = this._formFieldService.displayAsInvalid$;
    disabled$ = this._formFieldService.disabled$;

    markAsTouched() {
        this._formFieldService.markAsTouched();
    }

    setValueInGroup() {
        this._radioButtonGroupService.setValue(this.value());
    }
}

import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { disabled, form, FormField, FormRoot, required } from '@angular/forms/signals';
import { PuiCheckboxComponent, PuiCheckboxGroupComponent } from '@nexplore/practices-ui-tailwind';
import { validateBob } from '../validators';

@Component({
    selector: 'app-checkboxes',
    templateUrl: './checkboxes.component.html',
    imports: [PuiCheckboxGroupComponent, PuiCheckboxComponent, FormRoot, FormField],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckboxesComponent {
    readonly mainForm = form(
        signal({
            basicWithoutGroup: false,
            basicWithoutGroupRequired: false,
            basicWithoutGroupAsyncValidator: false,
            basic1: false,
            basic2: false,
            basic3: false,
            basic4: false,
            basic5: false,
            basicInline1: false,
            basicInline2: false,
            basicInline3: false,
            basicInline4: false,
            basicInline5: false,
            basicWithHint: false,
            required: false,
            requiredInputWithInitialValue: true,
            asyncValidator: false,
            disabled: true,
        }),
        (path) => {
            required(path.basicWithoutGroupRequired);
            validateBob(path.basicWithoutGroupAsyncValidator);
            required(path.required);
            required(path.requiredInputWithInitialValue);
            validateBob(path.asyncValidator);
            disabled(path.disabled);
        },
    );
}

import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { disabled, form, FormField, FormRoot, required } from '@angular/forms/signals';
import { PuiRadioButtonComponent, PuiRadioButtonGroupComponent } from '@nexplore/practices-ui-tailwind';
import { validateChoice } from '../validators';

@Component({
    selector: 'app-radio-buttons',
    templateUrl: './radio-buttons.component.html',
    imports: [PuiRadioButtonGroupComponent, PuiRadioButtonComponent, FormRoot, FormField],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RadioButtonsComponent {
    readonly mainForm = form(
        signal<
            Record<
                | 'basic'
                | 'basicWithHint'
                | 'required'
                | 'requiredInputWithInitialValue'
                | 'asyncValidator'
                | 'disabled',
                string | null
            >
        >({
            basic: null,
            basicWithHint: null,
            required: null,
            requiredInputWithInitialValue: '2',
            asyncValidator: null,
            disabled: '3',
        }),
        (path) => {
            required(path.required);
            required(path.requiredInputWithInitialValue);
            validateChoice(path.asyncValidator, '2', 'availableOption');
            disabled(path.disabled);
        }
    );
}

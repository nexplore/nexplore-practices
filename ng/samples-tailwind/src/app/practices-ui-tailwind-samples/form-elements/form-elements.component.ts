import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { disabled, form, FormField, FormRoot, pattern, required } from '@angular/forms/signals';
import {
    PuiButtonDirective,
    PuiCheckboxComponent,
    PuiFormDirective,
    PuiFormFieldComponent,
    PuiInputDirective,
    PuiLabelDirective,
    providePuiFormConfig,
} from '@nexplore/practices-ui-tailwind';

const initialBadge = { name: '', showCompany: false, company: '' };

@Component({
    selector: 'app-form-elements',
    templateUrl: './form-elements.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [providePuiFormConfig({ hideInvalidIfUntouched: true })],
    imports: [
        FormField,
        FormRoot,
        PuiFormDirective,
        PuiButtonDirective,
        PuiCheckboxComponent,
        PuiFormFieldComponent,
        PuiInputDirective,
        PuiLabelDirective,
    ],
})
export class FormElementsComponent {
    readonly badge = signal(initialBadge);
    readonly ready = signal(false);
    readonly fields = form(
        this.badge,
        (path) => {
            required(path.name, { message: 'Enter your name.' });
            pattern(path.name, /\S/, { message: 'Enter your name.' });
            disabled(path.company, ({ valueOf }) => !valueOf(path.showCompany));
            required(path.company, { message: 'Enter your company.' });
            pattern(path.company, /\S/, { message: 'Enter your company.' });
        },
        {
            submission: {
                action: async () => {
                    this.ready.set(true);
                    return undefined;
                },
            },
        },
    );

    reset() {
        this.fields().reset(initialBadge);
        this.ready.set(false);
    }
}

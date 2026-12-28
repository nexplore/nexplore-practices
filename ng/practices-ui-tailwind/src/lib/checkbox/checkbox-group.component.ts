import {
    ChangeDetectionStrategy,
    Component,
    computed,
    contentChildren,
    forwardRef,
    inject,
    input,
} from '@angular/core';
import { PuiReadonlyDirective } from '@nexplore/practices-ng-forms';
import { PuiLabelPipe } from '../labels/label.pipe';
import { PuiIconComponent } from '../icons/icon.component';
import { PuiValidationMessage } from '../form-field/validation-messages';
import { PUI_CHECKBOX_GROUP } from './checkbox-group.token';
import { PuiCheckboxComponent } from './checkbox.component';

let nextUniqueId = 0;

/**
 * Groups `pui-checkbox` elements in a fieldset, with a common legend, validation messages and readonly display.
 */
@Component({
    selector: 'pui-checkbox-group',
    providers: [{ provide: PUI_CHECKBOX_GROUP, useExisting: forwardRef(() => PuiCheckboxGroupComponent) }],
    templateUrl: './checkbox-group.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconComponent, PuiLabelPipe],
    host: { class: 'pui-checkbox-group' },
})
export class PuiCheckboxGroupComponent {
    private readonly _readonlyDirective = inject(PuiReadonlyDirective, { optional: true });

    readonly id = 'pui-checkbox-group-' + nextUniqueId++;

    readonly readonlyEmptyValuePlaceholder = input<string>();

    readonly hideOptional = input(false);

    readonly legend = input<string>();

    readonly isLegendSrOnly = input(false);

    readonly legendAsLabel = input(false);

    readonly hint = input<string>();

    readonly displayInline = input(false);

    readonly gapVariant = input<'default' | 'large'>('default');

    readonly hideGroupBorder = input(false);

    private readonly _checkboxes = contentChildren(PuiCheckboxComponent, { descendants: true });

    /** The labels of the checked checkboxes, for the readonly display. */
    protected readonly checkedLabels = computed(() =>
        this._checkboxes()
            .filter((checkbox) => checkbox.checked())
            .map((checkbox) => checkbox.label())
    );

    /** Whether the group is marked as optional: none of its checkboxes is required. */
    protected readonly isOptional = computed(() => {
        const checkboxes = this._checkboxes();
        return !this.hideOptional() && checkboxes.length > 0 && checkboxes.every((checkbox) => !checkbox.isRequired());
    });

    protected readonly displayAsInvalid = computed(() =>
        this._checkboxes().some((checkbox) => checkbox.displayAsInvalid())
    );

    protected readonly pending = computed(() => this._checkboxes().some((checkbox) => checkbox.isPending()));

    protected readonly dirty = computed(() => this._checkboxes().some((checkbox) => checkbox.isDirty()));

    /** The validation messages of all checkboxes, each key once. */
    protected readonly errors = computed(() => {
        const messages = new Map<string, PuiValidationMessage>();
        for (const checkbox of this._checkboxes()) {
            for (const message of checkbox.validationMessages()) {
                if (!messages.has(message.key)) messages.set(message.key, message);
            }
        }
        return [...messages.values()];
    });

    protected readonly isReadonly = computed(() => !!this._readonlyDirective?.isReadonlySignal());

    /** Marks the fields of all checkboxes as touched. */
    markAsTouched() {
        this._checkboxes().forEach((checkbox) => checkbox.markAsTouched());
    }
}

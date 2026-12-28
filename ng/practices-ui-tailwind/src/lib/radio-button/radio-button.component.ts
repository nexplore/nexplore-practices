import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { PuiTooltipButtonComponent } from '../tooltip/tooltip.component';
import { PUI_RADIO_BUTTON_GROUP } from './radio-button-group.token';

let nextUniqueId = 0;

/**
 * A radio button inside a `pui-radio-button-group`.
 */
@Component({
    selector: 'pui-radio-button',
    templateUrl: './radio-button.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiTooltipButtonComponent],
    host: { class: 'pui-radio-button' },
})
export class PuiRadioButtonComponent {
    protected readonly group = inject(PUI_RADIO_BUTTON_GROUP);

    /** The value of the form control when this radio button is selected. */
    readonly value = input<unknown>();

    readonly label = input<string>();

    readonly description = input<string>();

    readonly descriptionAsTooltip = input(false);

    private readonly _uniqueId = `radio-button-${nextUniqueId++}`;

    protected readonly inputId = computed(() => `${this.group.groupName()}-${this._uniqueId}`);

    readonly checked = computed(() => this.group.isSelected(this.value()));

    protected select() {
        this.group.select(this.value());
    }
}

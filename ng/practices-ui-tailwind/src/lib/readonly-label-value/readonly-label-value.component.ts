import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { FORM_CONFIG } from '../form/form.config';

@Component({
    selector: 'pui-readonly-label-value',
    templateUrl: './readonly-label-value.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-readonly-label-value' },
})
export class PuiReadonlyLabelValueComponent {
    private readonly _config = inject(FORM_CONFIG, { optional: true });

    readonly label = input<string>();

    /** Whether the label uses the small text style. Defaults to `useSmallTextForReadonlyLabel` of the form config. */
    readonly useSmallLabel = input<boolean | null>(null);

    protected readonly labelClassName = computed(() =>
        (this.useSmallLabel() ?? this._config?.useSmallTextForReadonlyLabel)
            ? 'text-xs font-normal'
            : 'text-base font-light',
    );
}

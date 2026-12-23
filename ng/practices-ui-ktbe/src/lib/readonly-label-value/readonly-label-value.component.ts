import { NgClass } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';

import { FORM_CONFIG } from '../form/form.config';

@Component({
    standalone: true,
    selector: 'puibe-readonly-label-value',
    templateUrl: './readonly-label-value.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgClass],
})
export class PuibeReadonlyLabelValueComponent {
    public readonly themeConfig = inject(FORM_CONFIG, { optional: true });
    public readonly useSmallLabelFallback = this.themeConfig?.useSmallTextForReadonlyLabel;

    @Input()
    public label: string;

    @Input()
    public useSmallLabel: boolean | null = null;
}

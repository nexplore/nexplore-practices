import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
    selector: 'pui-step-box',
    templateUrl: './step-box.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'max-w-step-box-max' },
})
export class PuiStepBoxComponent {
    readonly text = input('');
    readonly step = input(0);
    readonly inactive = input(false);
}

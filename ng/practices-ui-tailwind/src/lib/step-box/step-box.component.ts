import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
    selector: 'pui-step-box',
    templateUrl: './step-box.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-step-box', '[attr.data-inactive]': 'inactive() || null' },
})
export class PuiStepBoxComponent {
    readonly text = input('');
    readonly step = input(0);
    readonly inactive = input(false);
}

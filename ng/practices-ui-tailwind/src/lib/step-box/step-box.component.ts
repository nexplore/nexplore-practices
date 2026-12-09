import { ChangeDetectionStrategy, Component, HostBinding, input } from '@angular/core';

@Component({
    selector: 'pui-step-box',
    templateUrl: './step-box.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PuiStepBoxComponent {
    @HostBinding('class') public className = 'max-w-[50rem]';
    public readonly text = input('');
    public readonly step = input(0);
    public readonly inactive = input(false);
}

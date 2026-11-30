import { NgClass } from '@angular/common';
import { ChangeDetectionStrategy, Component, HostBinding, input } from '@angular/core';

@Component({
    standalone: true,
    selector: 'pui-step-box',
    templateUrl: './step-box.component.html',
    imports: [NgClass],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PuiStepBoxComponent {
    @HostBinding('class') public className = 'max-w-[50rem]';
    public readonly text = input('');
    public readonly step = input(0);
    public readonly inactive = input(false);
}

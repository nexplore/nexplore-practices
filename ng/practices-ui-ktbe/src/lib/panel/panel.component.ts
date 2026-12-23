import { NgClass } from '@angular/common';
import { ChangeDetectionStrategy, Component, HostBinding, Input } from '@angular/core';

@Component({
    standalone: true,
    selector: 'puibe-panel',
    templateUrl: './panel.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgClass],
})
export class PuibePanelComponent {
    @HostBinding('class')
    public className = 'block';

    @Input() public heading: string | null;

    @Input() public headingLevel = '2';

    @Input() public caption: string | null;

    @Input()
    public variant: 'sand' | 'white' = 'sand';

    @Input()
    public addItemPadding = true;
}

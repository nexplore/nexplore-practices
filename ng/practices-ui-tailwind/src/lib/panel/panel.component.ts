import { NgClass } from '@angular/common';
import { ChangeDetectionStrategy, Component, HostBinding, input } from '@angular/core';

@Component({
    standalone: true,
    selector: 'pui-panel',
    templateUrl: './panel.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgClass],
})
export class PuiPanelComponent {
    @HostBinding('class')
    className = 'block';

    readonly heading = input<string | null>(null);

    readonly headingLevel = input('2');

    readonly caption = input<string | null>(null);

    readonly variant = input<'highlight' | 'white'>('highlight');

    readonly addItemPadding = input(true);
}

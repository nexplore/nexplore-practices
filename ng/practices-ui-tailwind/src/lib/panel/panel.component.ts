import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
    selector: 'pui-panel',
    templateUrl: './panel.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-panel' },
})
export class PuiPanelComponent {
    readonly heading = input<string | null>(null);

    readonly headingLevel = input('2');

    readonly caption = input<string | null>(null);

    readonly variant = input<'highlight' | 'white'>('highlight');

    readonly addItemPadding = input(true);
}

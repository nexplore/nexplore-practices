import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type Alignment = 'right' | 'left';

@Component({
    selector: 'pui-timeline',
    template: '<ng-content />',
    host: { class: 'pui-timeline' },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PuiTimelineComponent {
    /** Default alignment of the timeline items */
    readonly alignment = input<Alignment>('left');
}

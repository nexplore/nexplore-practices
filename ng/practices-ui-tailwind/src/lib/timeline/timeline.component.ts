import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';

export type Alignment = 'right' | 'left';

@Component({
    selector: 'pui-timeline',
    template: '<ng-content />',
    encapsulation: ViewEncapsulation.None,
    styles: [
        `
            @reference '../../styles.css';
            :where(pui-timeline) {
                @apply flex flex-col gap-4;
            }

            :where(pui-timeline) > :where(pui-timeline-item):last-child .connecting-line {
                @apply hidden;
            }
        `,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PuiTimelineComponent {
    /** Default alignment of the timeline items */
    readonly alignment = input<Alignment>('left');
}

import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Alignment, PuiTimelineComponent } from '../timeline.component';

@Component({
    selector: 'pui-timeline-item',
    templateUrl: './timeline-item.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-timeline-item' },
})
export class PuiTimelineItemComponent {
    private readonly _timeline = inject(PuiTimelineComponent, { optional: true });

    /** Overrides the alignment set on the parent `pui-timeline` */
    readonly alignment = input<Alignment | null>(null);

    protected readonly effectiveAlignment = computed(() => this.alignment() ?? this._timeline?.alignment() ?? 'left');
}

import { Component } from '@angular/core';
import {
    PuiExpansionPanelComponent,
    PuiTimelineComponent,
    PuiTimelineItemComponent,
} from '@nexplore/practices-ui-tailwind';

@Component({
    standalone: true,
    selector: 'app-timeline',
    templateUrl: './timeline.component.html',
    imports: [PuiExpansionPanelComponent, PuiTimelineItemComponent, PuiTimelineComponent],
})
export class TimelineExampleComponent {
    protected readonly sides = ['left', 'right'] as const;
    protected readonly events = [
        { title: 'Guide updated', detail: 'Examples now share the same navigation and theme picker.' },
        { title: 'Tabs redesigned', detail: 'An underline marks the active tab. Arrow keys move between tabs.' },
        { title: 'Table headers pinned', detail: 'Column names stay visible while you scroll through the rows.' },
    ];
}

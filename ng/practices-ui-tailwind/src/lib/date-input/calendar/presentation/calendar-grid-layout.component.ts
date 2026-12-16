import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PuiCalendarToolbarComponent } from './calendar-toolbar.component';

@Component({
    selector: 'pui-calendar-grid-layout',
    imports: [PuiCalendarToolbarComponent],
    templateUrl: './calendar-grid-layout.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'pui-calendar-grid-layout',
    },
})
export class PuiCalendarGridLayoutComponent {}

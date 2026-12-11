import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-calendar-toolbar',
    templateUrl: './calendar-toolbar.component.html',
    host: { class: 'pui-calendar-toolbar' },
})
export class PuiCalendarToolbarComponent {}

import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-calendar-toolbar',
    templateUrl: './calendar-toolbar.component.html',
    host: { class: 'flex items-center justify-between gap-1' },
})
export class PuiCalendarToolbarComponent {}

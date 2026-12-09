import { ChangeDetectionStrategy, Component, HostBinding } from '@angular/core';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-calendar-toolbar',
    templateUrl: './calendar-toolbar.component.html',
    imports: [],
})
export class PuiCalendarToolbarComponent {
    @HostBinding('class')
    readonly className = 'flex items-center justify-between gap-1';
}

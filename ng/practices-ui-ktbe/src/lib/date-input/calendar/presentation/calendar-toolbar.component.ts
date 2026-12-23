import { Component, HostBinding, ChangeDetectionStrategy } from '@angular/core';

@Component({
    selector: 'puibe-calendar-toolbar',
    templateUrl: './calendar-toolbar.component.html',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.Eager,
})
export class PuibeCalendarToolbarComponent {
    @HostBinding('class')
    public readonly className = 'flex items-center justify-between gap-1';
}

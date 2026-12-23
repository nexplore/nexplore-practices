import { A11yModule } from '@angular/cdk/a11y';
import { NgClass } from '@angular/common';
import { Component, HostBinding, Input, ChangeDetectionStrategy } from '@angular/core';
import { CalendarPeriodItem } from '../../services/calendar-period.service';

@Component({
    selector: 'puibe-calendar-item',
    templateUrl: './calendar-item.component.html',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [NgClass, A11yModule],
})
export class PuibeCalendarItemComponent {
    @HostBinding('class')
    public readonly className = 'min-w-8 min-h-7 flex flex-1 justify-stretch';

    @HostBinding('class.max-h-8')
    @HostBinding('class.max-sm:max-h-9')
    @Input()
    public restrictSizeToCircle: boolean;

    @Input()
    public labelShort: string;

    @Input()
    public label: string;

    @Input()
    public selected: boolean;

    @Input()
    public today: boolean;

    @Input()
    public isOtherPeriod: boolean;

    @Input()
    public disabled: boolean;

    @Input()
    public focused: boolean;

    @Input()
    public set periodItem(value: CalendarPeriodItem) {
        this.labelShort = value.labelShort;
        this.label = value.label;
        this.isOtherPeriod = value.isOtherPeriod;
    }

    public isFocusable(): boolean {
        if (this.disabled) {
            return false;
        }

        return this.focused;
    }
}

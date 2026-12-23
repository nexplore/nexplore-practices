import { Component, HostBinding, Input, ChangeDetectionStrategy } from '@angular/core';

@Component({
    selector: 'puibe-calendar-row-label',
    templateUrl: './calendar-row-label.component.html',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.Eager,
})
export class PuibeCalendarRowLabelComponent {
    @HostBinding('class')
    public readonly className = 'min-w-8 min-h-7 flex flex-1 items-center justify-stretch font-light';

    @HostBinding('class.max-h-8')
    @HostBinding('class.max-sm:max-h-9')
    @Input()
    public restrictSizeToCircle: boolean;

    @HostBinding('class.font-light')
    @Input()
    public useFontLight: boolean;

    @Input()
    public labelShort: string;

    @Input()
    public label: string;
}

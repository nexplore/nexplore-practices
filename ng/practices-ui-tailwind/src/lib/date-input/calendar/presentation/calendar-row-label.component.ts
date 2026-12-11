import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-calendar-row-label',
    templateUrl: './calendar-row-label.component.html',
    imports: [],
    host: {
        class: 'pui-calendar-row-label',
        '[attr.data-circle]': "restrictSizeToCircle() ? 'true' : null",
    },
})
export class PuiCalendarRowLabelComponent {
    readonly restrictSizeToCircle = input(false);

    readonly useFontLight = input(false);

    readonly labelShort = input<string | undefined>('');

    readonly label = input<string | undefined>('');
}

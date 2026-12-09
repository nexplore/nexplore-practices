import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-calendar-row-label',
    templateUrl: './calendar-row-label.component.html',
    imports: [],
    host: {
        '[class]': 'className',
        '[class.max-h-8]': 'restrictSizeToCircle()',
        '[class.max-sm:max-h-9]': 'restrictSizeToCircle()',
        '[class.font-light]': 'useFontLight()',
    },
})
export class PuiCalendarRowLabelComponent {
    readonly className = 'min-w-8 min-h-7 flex flex-1 items-center justify-stretch font-light';

    readonly restrictSizeToCircle = input(false);

    readonly useFontLight = input(false);

    readonly labelShort = input<string | undefined>('');

    readonly label = input<string | undefined>('');
}

import { A11yModule } from '@angular/cdk/a11y';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { CalendarPeriodItem } from '../../services/calendar-period.service';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-calendar-item',
    templateUrl: './calendar-item.component.html',
    imports: [A11yModule],
    host: {
        '[class]': 'className',
        '[class.max-h-8]': 'restrictSizeToCircle()',
        '[class.max-sm:max-h-9]': 'restrictSizeToCircle()',
    },
})
export class PuiCalendarItemComponent {
    readonly className = 'min-w-8 min-h-7 flex flex-1 justify-stretch';

    readonly restrictSizeToCircle = input(false);

    readonly labelShort = input('');

    readonly label = input('');

    readonly selected = input(false);

    readonly today = input(false);

    readonly isOtherPeriod = input(false);

    readonly disabled = input(false);

    readonly focused = input(false);

    /** If set, provides `labelShort`, `label` and `isOtherPeriod` (taking precedence over the individual inputs). */
    readonly periodItem = input<CalendarPeriodItem>();

    readonly labelShortSignal = computed(() => this.periodItem()?.labelShort ?? this.labelShort());

    readonly labelSignal = computed(() => this.periodItem()?.label ?? this.label());

    readonly isOtherPeriodSignal = computed(() => this.periodItem()?.isOtherPeriod ?? this.isOtherPeriod());

    protected readonly itemClassName = computed(() => {
        const selected = this.selected();
        const disabled = this.disabled();
        return [
            selected ? 'bg-brand hover:bg-brand-hover text-white' : 'hover:bg-dark-highlight',
            this.isOtherPeriodSignal()
                ? 'text-dark-gray contrast-more:text-bgdark-solid font-light hover:text-black'
                : '',
            this.today() ? 'border-secondary border' : '',
            disabled
                ? 'text-dark-gray-50 hover:text-dark-gray-50 cursor-not-allowed font-light hover:bg-transparent'
                : 'cursor-pointer',
            selected && disabled ? 'bg-gray' : '',
        ].join(' ');
    });

    isFocusable(): boolean {
        if (this.disabled()) {
            return false;
        }

        return this.focused();
    }
}

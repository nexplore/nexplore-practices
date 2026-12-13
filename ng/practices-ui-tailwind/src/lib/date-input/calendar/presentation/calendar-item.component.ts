import { A11yModule } from '@angular/cdk/a11y';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { CalendarPeriodItem } from '../../services/calendar-period.service';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-calendar-item',
    templateUrl: './calendar-item.component.html',
    imports: [A11yModule],
    host: {
        class: 'pui-calendar-item',
        '[attr.data-circle]': "restrictSizeToCircle() ? 'true' : null",
    },
})
export class PuiCalendarItemComponent {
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
            selected ? 'bg-primary hover:bg-primary-hover text-primary-foreground' : 'hover:bg-accent-strong',
            this.isOtherPeriodSignal()
                ? 'text-muted-foreground contrast-more:text-surface-inverse font-light hover:text-surface-foreground'
                : '',
            this.today() ? 'border-secondary border' : '',
            disabled
                ? 'text-muted-foreground-subtle hover:text-muted-foreground-subtle cursor-not-allowed font-light hover:bg-transparent'
                : 'cursor-pointer',
            selected && disabled ? 'bg-border' : '',
        ].join(' ');
    });

    isFocusable(): boolean {
        if (this.disabled()) {
            return false;
        }

        return this.focused();
    }
}

import { Directive, computed, input } from '@angular/core';

@Directive({
    selector: '[puiCalendarToolbarItem]',
    host: {
        class: 'pui-calendar-toolbar-item',
        '[attr.slot]': 'slot()',
        '[attr.data-disabled]': "disabled() ? 'true' : null",
        '[attr.data-clickable]': "isClickableAndNotDisabled() ? 'true' : null",
        '[attr.data-readonly]': "readonly() ? 'true' : null",
        '[attr.data-rounded]': "roundedFull() ? 'full' : 'md'",
    },
})
export class PuiCalendarToolbarItemDirective {
    readonly disabled = input(false);

    readonly clickable = input(false);

    readonly isClickableAndNotDisabled = computed(() => this.clickable() && !this.disabled());

    readonly readonly = computed(() => !this.clickable());

    readonly slot = input<'left' | 'right' | 'left-before' | 'left-after'>('left');

    readonly roundedFull = input(false);
}

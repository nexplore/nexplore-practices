import { Directive, computed, input } from '@angular/core';

@Directive({
    selector: '[puiCalendarToolbarItem]',
    standalone: true,
    host: {
        '[class]': 'className',
        '[class.cursor-not-allowed]': 'disabled()',
        '[class.opacity-25]': 'disabled()',
        '[class.cursor-pointer]': 'isClickableAndNotDisabled()',
        '[class.hover:bg-surface-hover]': 'isClickableAndNotDisabled()',
        '[class.cursor-default]': 'readonly()',
        '[attr.slot]': 'slot()',
        '[class.rounded-full]': 'roundedFull()',
        '[class.rounded-md]': 'roundedMd()',
    },
})
export class PuiCalendarToolbarItemDirective {
    readonly className =
        'max-sm:text-h5 inline-flex p-1 transition duration-100 ease-in-out justify-center items-center';

    readonly disabled = input(false);

    readonly clickable = input(false);

    readonly isClickableAndNotDisabled = computed(() => this.clickable() && !this.disabled());

    readonly readonly = computed(() => !this.clickable());

    readonly slot = input<'left' | 'right' | 'left-before' | 'left-after'>('left');

    readonly roundedFull = input(false);

    readonly roundedMd = computed(() => !this.roundedFull());
}

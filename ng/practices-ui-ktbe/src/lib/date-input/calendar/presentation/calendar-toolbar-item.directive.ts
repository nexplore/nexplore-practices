import { Directive, HostBinding, Input } from '@angular/core';

@Directive({
    selector: '[puibeCalendarToolbarItem]',
    standalone: true,
})
export class PuibeCalendarToolbarItemDirective {
    @HostBinding('class')
    public readonly className =
        'puibe-calendar-toolbar-item max-sm:text-h5 p-1 transition duration-100 ease-in-out justify-center items-center';

    @HostBinding('class.cursor-not-allowed')
    @HostBinding('class.opacity-25')
    @Input()
    public disabled: boolean;

    @Input()
    public clickable: boolean;

    @HostBinding('class.cursor-pointer')
    @HostBinding('class.hover:bg-sand-hover')
    public get isClickableAndNotDisabled() {
        return this.clickable && !this.disabled;
    }

    @HostBinding('class.cursor-default')
    public get readonly(): boolean {
        return !this.clickable;
    }

    @HostBinding('attr.slot')
    @Input()
    public slot: 'left' | 'right' | 'left-before' | 'left-after' = 'left';

    @HostBinding('class.rounded-full')
    @Input()
    public roundedFull: boolean;

    @HostBinding('class.rounded-md')
    public get roundedMd() {
        return !this.roundedFull;
    }
}

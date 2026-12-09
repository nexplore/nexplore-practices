import { booleanAttribute, computed, Directive, ElementRef, inject, input } from '@angular/core';
import { PuiClickCommandDirective } from '@nexplore/practices-ng-commands';

export type Variant = 'primary' | 'secondary' | 'neutral' | 'danger' | 'danger-primary' | 'accept' | 'accept-primary';
export type Size = 'large' | 'large-round' | 'small' | 'small-round' | 'default';

const className =
    'group inline-flex items-center justify-center gap-1 overflow-hidden no-underline rounded-button border border-solid transition-all ease-linear duration-200 aria-disabled:cursor-default';
const primaryClassNames = `bg-bgbutton-primary text-fgbutton-primary border-borderbutton-primary hover:text-white focus:text-white aria-disabled:bg-gray aria-disabled:border-gray disabled:bg-gray disabled:border-gray`;
const secondaryClassNames = `bg-bgbutton-default text-fgbutton-default border-borderbutton-default hover:text-black focus:text-black aria-disabled:border-bgbutton-primary aria-disabled:opacity-30 disabled:border-bgbutton-primary disabled:opacity-30`;
const neutralClassNames = `bg-background text-foreground border-borderbutton-default hover:text-foreground focus:text-foreground aria-disabled:opacity-30 disabled:opacity-30`;
const dangerClassNames =
    'bg-white text-red border-red hover:text-red focus:text-red aria-disabled:opacity-30 disabled:opacity-30';
const dangerPrimaryClassNames =
    'bg-brand text-white border-brand hover:text-white focus:text-white aria-disabled:opacity-30 disabled:opacity-30';
const acceptClassNames =
    'bg-white text-green border-green hover:text-green focus:text-green aria-disabled:opacity-30 disabled:opacity-30';
const acceptPrimaryClassNames =
    'bg-green text-white border-green hover:text-white focus:text-white aria-disabled:opacity-30 disabled:opacity-30';

const defaultSizeClassNames =
    'text-base font-medium h-button-size py-button-vertical-padding px-button-horizontal-padding';
const largeSizeClassNames = 'text-base font-medium h-button-size-lg py-3 px-10';
const largeRoundSizeClassNames = 'text-base font-medium h-button-size-lg w-button-size-lg py-3 px-4';
const smallSizeClassNames = 'text-small h-button-size-sm p-1';
const smallRoundSizeClassNames = 'text-small h-button-size-sm w-button-size-sm p-1 rounded-full';
const scaleClassNames = `hover:scale-105 focus:scale-105 aria-disabled:scale-100 disabled:scale-100`;

function variantClassNames(variant: Variant) {
    switch (variant) {
        case 'primary':
            return primaryClassNames;
        case 'secondary':
            return secondaryClassNames;
        case 'neutral':
            return neutralClassNames;
        case 'danger':
            return dangerClassNames;
        case 'danger-primary':
            return dangerPrimaryClassNames;
        case 'accept':
            return acceptClassNames;
        case 'accept-primary':
            return acceptPrimaryClassNames;
        default:
            return secondaryClassNames;
    }
}

function sizeClassNames(size: Size) {
    switch (size) {
        case 'default':
            return defaultSizeClassNames;
        case 'large':
            return largeSizeClassNames;
        case 'large-round':
            return largeRoundSizeClassNames;
        case 'small':
            return smallSizeClassNames;
        case 'small-round':
            return smallRoundSizeClassNames;
        default:
            return largeSizeClassNames;
    }
}

@Directive({
    selector: 'button[puiButton], a[puiButton]',
    hostDirectives: [
        {
            directive: PuiClickCommandDirective,
            inputs: ['puiClickCommand: clickCommand', 'commandArgs', 'commandOptions'],
        },
    ],
    host: {
        '[class]': 'hostClass()',
        '[attr.type]': 'hostType()',
        '[attr.disabled]': 'disabled() ? "" : null',
        '[attr.aria-disabled]': 'isBusy() ? "true" : null',
    },
})
export class PuiButtonDirective {
    private readonly _isButtonElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.tagName === 'BUTTON';
    private readonly _clickCommandDirective = inject(PuiClickCommandDirective);

    readonly variant = input<Variant>('neutral');

    readonly size = input<Size>('default');

    readonly busy = input(false, { transform: booleanAttribute });

    readonly scaleOnHover = input(true, { transform: booleanAttribute });

    readonly disabled = input(false, { transform: booleanAttribute });

    /** The button type. Defaults to `button` for `<button>` elements (instead of the native `submit`). */
    readonly type = input<string | undefined>(undefined);

    /** `true` while the `busy` input is set or the bound click command is running. */
    readonly isBusy = computed(
        () => this.busy() || (this._clickCommandDirective.commandSignal()?.busySignal() ?? false),
    );

    protected readonly hostClass = computed(() =>
        [
            className,
            variantClassNames(this.variant()),
            sizeClassNames(this.size()),
            this.scaleOnHover() ? `${scaleClassNames} will-change-transform` : '',
        ].join(' '),
    );

    protected readonly hostType = computed(() => this.type() ?? (this._isButtonElement ? 'button' : null));
}

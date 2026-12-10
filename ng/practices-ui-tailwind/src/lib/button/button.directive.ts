import { booleanAttribute, computed, Directive, ElementRef, inject, input } from '@angular/core';
import { PuiClickCommandDirective } from '@nexplore/practices-ng-commands';

export type Variant = 'primary' | 'secondary' | 'neutral' | 'danger' | 'danger-primary' | 'accept' | 'accept-primary';
export type Size = 'large' | 'large-round' | 'small' | 'small-round' | 'default';

const className =
    'group inline-flex items-center justify-center gap-1 overflow-hidden no-underline rounded-button border border-solid transition-all ease-linear duration-200 aria-disabled:cursor-default';
const primaryClassNames = `bg-button-primary text-button-primary-foreground border-button-primary-border hover:text-button-primary-foreground focus:text-button-primary-foreground aria-disabled:bg-border aria-disabled:border-border disabled:bg-border disabled:border-border`;
const secondaryClassNames = `bg-button-default text-button-default-foreground border-button-default-border hover:text-button-default-foreground focus:text-button-default-foreground aria-disabled:border-button-primary aria-disabled:opacity-30 disabled:border-button-primary disabled:opacity-30`;
const neutralClassNames = `bg-background text-foreground border-button-default-border hover:text-foreground focus:text-foreground aria-disabled:opacity-30 disabled:opacity-30`;
const dangerClassNames =
    'bg-surface text-destructive border-destructive hover:text-destructive focus:text-destructive aria-disabled:opacity-30 disabled:opacity-30';
const dangerPrimaryClassNames =
    'bg-destructive text-destructive-foreground border-destructive hover:text-destructive-foreground focus:text-destructive-foreground aria-disabled:opacity-30 disabled:opacity-30';
const acceptClassNames =
    'bg-surface text-success border-success hover:text-success focus:text-success aria-disabled:opacity-30 disabled:opacity-30';
const acceptPrimaryClassNames =
    'bg-success text-success-foreground border-success hover:text-success-foreground focus:text-success-foreground aria-disabled:opacity-30 disabled:opacity-30';

const defaultSizeClassNames =
    'text-base font-medium h-button-size py-button-padding-y px-button-padding-x';
const largeSizeClassNames = 'text-base font-medium h-button-size-lg py-3 px-10';
const largeRoundSizeClassNames = 'text-base font-medium h-button-size-lg w-button-size-lg py-3 px-4';
const smallSizeClassNames = 'text-sm h-button-size-sm p-1';
const smallRoundSizeClassNames = 'text-sm h-button-size-sm w-button-size-sm p-1 rounded-full';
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

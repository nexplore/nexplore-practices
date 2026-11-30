import {
    booleanAttribute,
    Directive,
    effect,
    ElementRef,
    inject,
    input,
    linkedSignal,
    OnInit,
    signal,
    untracked,
} from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { PuiClickCommandDirective } from '@nexplore/practices-ng-commands';
import { trace } from '@nexplore/practices-ng-logging';
import { PuiMigratingClickCommandHostDirective } from '../command/migrating-click-command-host.directive';
import { setHostAttr, setHostClassNames } from '../util/utils';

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
    standalone: true,
    selector: 'button[puiButton], a[puiButton]',
    hostDirectives: [
        {
            directive: PuiMigratingClickCommandHostDirective,
            inputs: ['clickCommand', 'commandArgs', 'commandOptions'],
        },
    ],
})
export class PuiButtonDirective implements OnInit {
    private _elementRef = inject<ElementRef<HTMLButtonElement | HTMLAnchorElement>>(ElementRef);

    readonly variant = input<Variant>('neutral');

    readonly size = input<Size>('default');

    readonly busy = input(false, { transform: booleanAttribute });

    readonly scaleOnHover = input(true, { transform: booleanAttribute });

    readonly disabled = input(false, { transform: booleanAttribute });

    readonly type = input<string | undefined>(undefined);

    /**
     * If `true` disables the new default animation behavior, which somehwat smoothes out the scale animation, but may impact performance.
     *
     * @internal @deprecated This property is experimental, and might get removed in the future
     **/
    readonly disableSmoothAnimationTransform = input(false, { transform: booleanAttribute });

    /** The busy state currently in effect (bound via `busy` or derived from the click command). */
    readonly isBusy = linkedSignal(() => this.busy());

    private readonly _disabledOverride = signal(false);

    readonly variant$ = toObservable(this.variant);
    readonly size$ = toObservable(this.size);
    readonly busy$ = toObservable(this.isBusy);

    constructor() {
        const clickCommandDirective = inject(PuiClickCommandDirective);

        effect(() => {
            const command = clickCommandDirective.commandSignal();
            if (command) {
                const busy = command.busySignal();
                untracked(() => {
                    trace('puiClickCommand', this._elementRef.nativeElement, 'Setting busy signal', busy, this);
                    this.isBusy.set(busy);
                });
            }
        });

        effect(() => {
            const scaleOnHover = this.scaleOnHover();
            setHostClassNames(
                {
                    [className]: true,
                    [variantClassNames(this.variant())]: true,
                    [sizeClassNames(this.size())]: true,
                    [scaleClassNames]: scaleOnHover === true,
                    ['will-change-transform']: scaleOnHover && !this.disableSmoothAnimationTransform(),
                },
                this._elementRef,
            );
        });

        effect(() => {
            const disabled = this._disabledOverride() || this.disabled();
            const busy = this.isBusy();
            this._updateDisabledAttribute(disabled, busy);
        });
    }

    ngOnInit() {
        if (this._elementRef.nativeElement.tagName === 'BUTTON' && !this.type()) {
            (this._elementRef.nativeElement as HTMLButtonElement).type = 'button';
        }
    }

    overrideDisabled(value: boolean) {
        this._disabledOverride.set(value);
    }

    private _updateDisabledAttribute(disabled: boolean, busy: boolean) {
        setTimeout(() => {
            setHostAttr('disabled', disabled, this._elementRef);

            const ariaDisabled = busy ? 'true' : false;
            setHostAttr('aria-disabled', ariaDisabled, this._elementRef);
        });
    }
}

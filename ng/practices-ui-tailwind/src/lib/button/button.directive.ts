import { booleanAttribute, computed, Directive, ElementRef, inject, input } from '@angular/core';
import { PuiClickCommandDirective } from '@nexplore/practices-ng-commands';

export type Variant = 'primary' | 'secondary' | 'neutral' | 'danger' | 'danger-primary' | 'accept' | 'accept-primary';
export type Size = 'large' | 'large-round' | 'small' | 'small-round' | 'default';

@Directive({
    selector: 'button[puiButton], a[puiButton]',
    hostDirectives: [
        {
            directive: PuiClickCommandDirective,
            inputs: ['puiClickCommand: clickCommand', 'commandArgs', 'commandOptions'],
        },
    ],
    host: {
        class: 'pui-button',
        '[attr.data-variant]': 'variant()',
        '[attr.data-size]': 'size()',
        '[attr.data-scale-on-hover]': "scaleOnHover() ? 'true' : 'false'",
        '[attr.type]': 'hostType()',
        '[attr.disabled]': 'disabled() ? "" : null',
        '[attr.aria-busy]': 'isBusy() ? "true" : null',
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
        () => this.busy() || (this._clickCommandDirective.commandSignal()?.busySignal() ?? false)
    );

    protected readonly hostType = computed(() => this.type() ?? (this._isButtonElement ? 'button' : null));
}

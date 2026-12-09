import { afterRenderEffect, computed, Directive, ElementRef, inject, input } from '@angular/core';
import { setHostClassNames } from '../util/utils';
import { puiIconDefaults } from './defaults';
import { IconDirection, IconDirectionInput, IconSize, IconSizeInput } from './icon.interface';
import { applyIconDirection } from './util';

/**
 * Common base directive for all icons
 */
@Directive({
    host: { '[class]': 'hostClass()' },
})
export class PuiIconDirectiveBase {
    protected readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

    protected baseDirection: IconDirectionInput = IconDirection.DOWN;

    /** The classes of the host element. */
    protected readonly hostClass = computed(() => puiIconDefaults.className);

    /**
     * Rotates the icon into the specified direction
     */
    readonly direction = input<IconDirectionInput | null | undefined>(undefined);

    /**
     * Allows to customize the size of the icon. By default, no size is applied.
     */
    readonly size = input<IconSizeInput>(IconSize.NONE);

    constructor() {
        let isFirstRender = true;
        afterRenderEffect(() => {
            const element = this.getHostElement();
            applyIconDirection(this.direction(), this.baseDirection, element);
            setHostClassNames(this.getSizeClasses(this.size()), element);

            if (isFirstRender) {
                // Set transition only after initial render, so there is no weird initial animation
                element.classList.add('transition-all');
                isFirstRender = false;
            }
        });
    }

    protected getSizeClasses(size: IconSizeInput): { [key: string]: boolean } {
        return {
            'h-full w-full': size === IconSize.FIT,
            'w-2': size === IconSize.XXS,
            'w-4': size === IconSize.XS,
            'w-6': size === IconSize.S,
            'w-8': size === IconSize.M,
            'w-16': size === IconSize.L,
        };
    }

    protected getHostElement(): HTMLElement {
        return this._elementRef.nativeElement.querySelector<HTMLElement>('svg') ?? this._elementRef.nativeElement;
    }
}

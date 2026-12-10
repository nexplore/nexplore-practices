import { afterNextRender, computed, Directive, input, signal } from '@angular/core';
import { IconDirection, IconDirectionInput, IconSize, IconSizeInput } from './icon.interface';
import { resolveIconRotation } from './util';

/**
 * Common base directive for all icons
 */
@Directive({
    host: {
        class: 'pui-icon',
        '[attr.data-size]': 'size() || null',
        '[attr.data-rotation]': 'rotation()',
        '[attr.data-ready]': "isReady() ? 'true' : null",
    },
})
export class PuiIconDirectiveBase {
    protected baseDirection: IconDirectionInput = IconDirection.DOWN;

    /**
     * Rotates the icon into the specified direction
     */
    readonly direction = input<IconDirectionInput | null | undefined>(undefined);

    /**
     * Allows to customize the size of the icon. By default, no size is applied.
     */
    readonly size = input<IconSizeInput>(IconSize.NONE);

    protected readonly rotation = computed(() => resolveIconRotation(this.direction(), this.baseDirection));

    protected readonly isReady = signal(false);

    constructor() {
        // Enable transition only after initial render so there is no initial rotation animation
        afterNextRender(() => {
            this.isReady.set(true);
        });
    }
}

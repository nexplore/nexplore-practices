import type { Injector } from '@angular/core';

/**
 * Tries to destroy the injector if it has a destroy method.
 *
 * @param injector The injector to destroy.
 */
export function tryDestroyInjector(injector: Injector): void {
    const destroyable = injector as (Injector & { destroy?: () => void }) | null | undefined;
    if (destroyable?.destroy) {
        // Try to destroy the previous injector. TODO: There is no public API for this
        destroyable.destroy();
    }
}

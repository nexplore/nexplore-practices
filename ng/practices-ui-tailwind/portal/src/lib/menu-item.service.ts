import { computed, inject, Signal } from '@angular/core';
import { isActive as isRouterLinkActive, IsActiveMatchOptions, Router } from '@angular/router';

/**
 * Creates a signal telling whether a menu item is active.
 *
 * An explicit `isActive` value wins. Otherwise the item is active when its `routerLink` matches the current router state.
 * Must be called in an injection context (e.g. a directive field initializer).
 */
export function menuItemActive(inputs: {
    routerLink: Signal<string | null | undefined>;
    routerLinkActiveOptions: Signal<Partial<IsActiveMatchOptions> | undefined>;
    isActive: Signal<boolean | null | undefined>;
}): Signal<boolean> {
    const router = inject(Router, { optional: true });

    const routerLinkActive = computed(() => {
        const routerLink = inputs.routerLink();
        return router && routerLink ? isRouterLinkActive(routerLink, router, inputs.routerLinkActiveOptions()) : null;
    });

    return computed(() => inputs.isActive() ?? routerLinkActive()?.() ?? false);
}

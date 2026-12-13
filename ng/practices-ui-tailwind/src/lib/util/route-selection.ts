import { computed, inject, Signal } from '@angular/core';
import { Router } from '@angular/router';

export function injectRouteSelection(parameter: Signal<string | undefined>) {
    const router = inject(Router, { optional: true });
    const value = computed(() => {
        const key = parameter();
        if (!key || !router) return undefined;
        return router.lastSuccessfulNavigation()?.finalUrl?.queryParamMap.get(key) ?? null;
    });
    function navigate(id: string, replaceUrl = false) {
        const key = parameter();
        if (!key || !router) return false;
        void router.navigate([], {
            queryParams: { [key]: id },
            queryParamsHandling: 'merge',
            preserveFragment: true,
            replaceUrl,
        });
        return true;
    }
    return { value, navigate };
}

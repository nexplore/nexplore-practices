import { computed, Directive, inject, input } from '@angular/core';
import { isActive, IsActiveMatchOptions, Router, RouterLink, UrlTree } from '@angular/router';

@Directive({
    selector: '[puiMenuItem]',
    host: {
        '[attr.data-state]': "active() ? 'active' : 'inactive'",
        '[attr.aria-current]': "active() ? 'page' : null",
        '[attr.data-animated]': "withAnimation() ? 'true' : 'false'",
    },
})
export class PuiMenuItemDirective {
    private readonly _router = inject(Router, { optional: true });
    private readonly _link = inject(RouterLink, { self: true, optional: true });
    readonly routerLink = input<string | readonly unknown[] | UrlTree | null>();
    readonly routerLinkActiveOptions = input<Partial<IsActiveMatchOptions>>();
    readonly isActive = input<boolean | null>();
    readonly withAnimation = input(true);

    private readonly _match = computed(() => {
        if (this.routerLink() == null) return null;
        const tree = this._link?.urlTree;
        return tree && this._router ? isActive(tree, this._router, this.routerLinkActiveOptions()) : null;
    });
    readonly active = computed(() => this.isActive() ?? this._match()?.() ?? false);
}

export const menuItemBehavior = {
    directive: PuiMenuItemDirective,
    inputs: ['routerLink', 'routerLinkActiveOptions', 'isActive', 'withAnimation'],
};

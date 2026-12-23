import { inject, Injectable, isDevMode, OnDestroy } from '@angular/core';
import {
    isActive,
    IsActiveMatchOptions,
    NavigationEnd,
    Router,
    RouterLink,
    UrlSerializer,
    UrlTree,
} from '@angular/router';
import { BehaviorSubject, combineLatest, filter, map, Observable, startWith, Subject } from 'rxjs';

/** Same value types as accepted by Angular's `RouterLink` input. */
export type MenuItemRouterLink = readonly unknown[] | string | UrlTree | null | undefined;

/**
 * Same shapes as accepted by Angular's `RouterLinkActive.routerLinkActiveOptions` input. Unlike `RouterLinkActive`,
 * `null` and `undefined` both mean the default subset matching, as they did before.
 */
export type MenuItemRouterLinkActiveOptions = { exact: boolean } | Partial<IsActiveMatchOptions> | null | undefined;

const subsetMatchOptions: IsActiveMatchOptions = {
    paths: 'subset',
    queryParams: 'subset',
    fragment: 'ignored',
    matrixParams: 'ignored',
};
const exactMatchOptions: IsActiveMatchOptions = {
    paths: 'exact',
    queryParams: 'exact',
    fragment: 'ignored',
    matrixParams: 'ignored',
};
const noUnresolvableLink = Symbol('noUnresolvableLink');

@Injectable()
export class MenuItemService implements OnDestroy {
    private _routerLink: MenuItemRouterLink = null;
    private _routerLinkChangeSubject = new Subject<void>();
    /** `null` until the first check, which always evaluates. */
    private _angularRouterLinkState: readonly unknown[] | null = null;
    private _navLinkSubject = new BehaviorSubject<MenuItemRouterLink>(null);
    private _routerLinkActiveOptionsSubject = new BehaviorSubject<MenuItemRouterLinkActiveOptions>(null);
    private _navLinkActiveOptionsSubject = new BehaviorSubject<MenuItemRouterLinkActiveOptions>(null);
    private _isActiveSubject = new BehaviorSubject<boolean>(null);
    /** Last link that could not be resolved, so that the same link is reported only once. */
    private _unresolvableLink: unknown = noUnresolvableLink;

    /** Angular's `RouterLink` on the same element, if any. Its URL is the actual navigation target. */
    private readonly _angularRouterLink = inject(RouterLink, { self: true, optional: true });
    private readonly _urlSerializer = inject(UrlSerializer);

    private _routerNavigationEnd$: Observable<NavigationEnd> = this._router.events.pipe(
        filter((event) => event instanceof NavigationEnd),
        map((event) => event as NavigationEnd),
        startWith(null)
    );
    public readonly routerLinkActive$ = combineLatest([
        this._navLinkSubject,
        this._routerLinkActiveOptionsSubject,
        this._navLinkActiveOptionsSubject,
        this._isActiveSubject,
        this._routerNavigationEnd$,
        // With `RouterLink`, the first evaluation comes from the first `ngDoCheck`, right after `ngOnInit`.
        this._angularRouterLink
            ? this._routerLinkChangeSubject
            : this._routerLinkChangeSubject.pipe(startWith(undefined)),
    ]).pipe(
        map(([navLink, routerLinkActiveOptions, navLinkActiveOptions, isActiveInput]) => {
            if (isActiveInput != null) {
                return isActiveInput;
            }
            const urlTree = this._toUrlTree(navLink);
            const options = toMatchOptions(navLinkActiveOptions ?? routerLinkActiveOptions);
            return urlTree ? isActive(urlTree, this._router, options)() : false;
        })
    );

    constructor(private _router: Router) {}

    /** Whether the item is a link, for styling. With `RouterLink`, even an empty link navigates. */
    public get hasLink(): boolean {
        const routerLink = this._routerLink;
        const hasRouterLink = this._angularRouterLink ? routerLink != null : !isEmptyLink(routerLink);
        return !isEmptyLink(this._navLinkSubject.value) || hasRouterLink;
    }

    /**
     * Link of the item. When Angular's `RouterLink` is on the same element, its URL (the actual navigation target) is
     * used for the active state. Otherwise the link is handled like a `navLink`. `''` and `[]` count as no link.
     */
    public setRouterLink(value: MenuItemRouterLink) {
        // A binding that creates an equal commands array on every change detection is no change.
        const changed = !shallowEqual(value, this._routerLink);
        this._routerLink = value;
        if (changed && !this._angularRouterLink) {
            this._routerLinkChangeSubject.next();
        }
        // With `RouterLink`, `checkAngularRouterLink` re-evaluates once the `RouterLink` inputs are updated as well.
    }

    /**
     * Link used only for the active state. Takes precedence over `routerLink`. Strings are parsed as absolute URLs,
     * `''` and `[]` count as no link.
     */
    public setNavLink(value: MenuItemRouterLink) {
        if (!shallowEqual(value, this._navLinkSubject.value)) {
            this._navLinkSubject.next(value);
        }
    }

    public setRouterLinkActiveOptions(value: MenuItemRouterLinkActiveOptions) {
        if (!shallowEqual(value, this._routerLinkActiveOptionsSubject.value)) {
            this._routerLinkActiveOptionsSubject.next(value);
        }
    }

    /** Takes precedence over the `routerLinkActiveOptions`. */
    public setNavLinkActiveOptions(value: MenuItemRouterLinkActiveOptions) {
        if (!shallowEqual(value, this._navLinkActiveOptionsSubject.value)) {
            this._navLinkActiveOptionsSubject.next(value);
        }
    }

    /**
     * Re-evaluates the active state when the inputs of Angular's `RouterLink` changed. To be called from `ngDoCheck`,
     * which runs after all inputs of the element are set, as `RouterLink` does not expose changes of its inputs.
     */
    public checkAngularRouterLink() {
        const routerLink = this._angularRouterLink;
        if (!routerLink) {
            return;
        }
        const state = [
            this._routerLink,
            routerLink.queryParams,
            routerLink.fragment,
            routerLink.queryParamsHandling,
            routerLink.preserveFragment,
            routerLink.relativeTo,
        ];
        // Compared shallowly, so that bindings creating equal arrays or objects on every change detection are no change.
        const previousState = this._angularRouterLinkState;
        if (!previousState || state.some((value, index) => !shallowEqual(value, previousState[index]))) {
            this._angularRouterLinkState = state;
            this._routerLinkChangeSubject.next();
        }
    }

    public get isActive$() {
        return this._isActiveSubject.asObservable();
    }
    public setIsActive(value: boolean) {
        return this._isActiveSubject.next(value);
    }

    /**
     * Links that cannot be resolved (e.g. `{ outlets }` not as last command, or a malformed URL string) count as no
     * link, so that the error does not end `routerLinkActive$` and freeze the active state for good.
     */
    private _toUrlTree(navLink: MenuItemRouterLink): UrlTree | null {
        const link = isEmptyLink(navLink) ? this._routerLink : navLink;
        try {
            let urlTree: UrlTree | null = null;
            if (!isEmptyLink(navLink)) {
                urlTree = this._toAbsoluteUrlTree(navLink);
            } else if (!isEmptyLink(this._routerLink)) {
                urlTree = this._angularRouterLink?.urlTree ?? this._toAbsoluteUrlTree(this._routerLink);
            }
            this._unresolvableLink = noUnresolvableLink;
            return urlTree;
        } catch (error) {
            // Evaluated on every navigation, so the same unresolvable link is reported only once.
            if (isDevMode() && !shallowEqual(link, this._unresolvableLink)) {
                console.warn('Menu item link cannot be resolved and counts as no link for the active state.', error);
            }
            this._unresolvableLink = link;
            return null;
        }
    }

    /** Strings are parsed as absolute URLs and commands are resolved from the root. */
    private _toAbsoluteUrlTree(link: Exclude<MenuItemRouterLink, null | undefined>): UrlTree {
        if (link instanceof UrlTree) {
            return link;
        }
        // `UrlSerializer.parse` throws on malformed URLs, unlike `Router.parseUrl`, which falls back to `/`.
        return Array.isArray(link) ? this._router.createUrlTree(link) : this._urlSerializer.parse(link as string);
    }

    public ngOnDestroy(): void {
        this._navLinkSubject.complete();
        this._routerLinkActiveOptionsSubject.complete();
        this._navLinkActiveOptionsSubject.complete();
        this._isActiveSubject.complete();
        this._routerLinkChangeSubject.complete();
    }
}

/** `''` and `[]` count as no link, so placeholder links do not mark an item as active on every route. */
function isEmptyLink(link: MenuItemRouterLink): link is null | undefined | '' | readonly [] {
    return link == null || link === '' || (Array.isArray(link) && link.length === 0);
}

/** Interprets set options like Angular's `RouterLinkActive` does; `null` and `undefined` mean subset matching. */
function toMatchOptions(options: MenuItemRouterLinkActiveOptions): IsActiveMatchOptions {
    if (!options) {
        return subsetMatchOptions;
    }
    const matchOptions = options as Partial<IsActiveMatchOptions>;
    if (matchOptions.paths || matchOptions.matrixParams || matchOptions.queryParams || matchOptions.fragment) {
        const definedOptions = Object.fromEntries(Object.entries(matchOptions).filter(([, value]) => value != null));
        return { ...subsetMatchOptions, ...definedOptions };
    }
    return (options as { exact?: boolean }).exact ? exactMatchOptions : subsetMatchOptions;
}

/**
 * Equal references, or arrays or plain objects with the same entries (compared by reference). Commands with inline
 * objects (e.g. matrix params or `outlets`) therefore count as changed whenever the binding creates a new object,
 * which only costs an additional evaluation of the active state.
 */
function shallowEqual(a: unknown, b: unknown): boolean {
    if (a === b) {
        return true;
    }
    if (Array.isArray(a) && Array.isArray(b)) {
        return a.length === b.length && a.every((value, index) => value === b[index]);
    }
    if (isPlainObject(a) && isPlainObject(b)) {
        const keys = Object.keys(a);
        return keys.length === Object.keys(b).length && keys.every((key) => key in b && a[key] === b[key]);
    }
    return false;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
    if (value === null || typeof value !== 'object') {
        return false;
    }
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
}

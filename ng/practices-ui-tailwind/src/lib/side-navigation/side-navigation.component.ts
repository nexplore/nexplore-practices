import { A11yModule } from '@angular/cdk/a11y';
import { BreakpointObserver } from '@angular/cdk/layout';
import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    ElementRef,
    Injector,
    TemplateRef,
    afterNextRender,
    computed,
    effect,
    inject,
    input,
    linkedSignal,
    model,
    output,
    untracked,
    viewChild,
    viewChildren,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Params, Router } from '@angular/router';
import { TitleService } from '@nexplore/practices-ui';
import { Observable, combineLatest, filter, map, of, startWith, switchMap } from 'rxjs';

import { RouterUtilService } from '../router-util.service';
import { PuiShellService, RequestOpenRouteInSideMenuConfig } from '../shell/shell.service';
import { PUIBE_BREAKPOINT_MAX_W_LG } from '../util/constants';

import {
    applyUrlParams,
    collectRouteParams,
    getHrefRelativePath,
    getWindowHrefRelativePath,
} from '../util/router.utils';
import { compareUrlWithWildcards } from '../util/utils';
import { PuiSideNavigationItemComponent } from './item/side-navigation-item.component';
import { PuiSideNavigationPaneComponent } from './pane/side-navigation-pane.component';
import { PuiMetaRoute, PuiMetaRoutes } from './side-navigation.interface';

type PuiMetaRouteExt = PuiMetaRoute & { pathFromRoot?: string[] | null };

export type PuiSideNavigationPane = { route: PuiMetaRouteExt; parents: PuiMetaRoute[]; comparableKey: string };

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-side-navigation',
    templateUrl: './side-navigation.component.html',
    styles: [
        `
            @media (max-width: 1180px) {
                [data-subtle-scroll-container]::-webkit-scrollbar {
                    height: 0px;
                    width: 6px;
                }

                [data-subtle-scroll-container]::-webkit-scrollbar-thumb:hover {
                    background: var(--scrollbar-thumb-hover);
                }

                [data-subtle-scroll-container]::-webkit-scrollbar-thumb {
                    background: var(--scrollbar-thumb);
                    border-radius: var(--scrollbar-thumb-radius);
                }
            }
        `,
    ],
    imports: [NgTemplateOutlet, PuiSideNavigationPaneComponent, PuiSideNavigationItemComponent, A11yModule],
})
export class PuiSideNavigationComponent {
    /** Optional, without it the route titles are displayed as they are */
    private _titleService = inject(TitleService, { optional: true });
    private _router = inject(Router, { optional: true });
    private _activatedRoute = inject(ActivatedRoute, { optional: true });
    private _shellService = inject(PuiShellService, { optional: true });
    private _breakpointObserver = inject(BreakpointObserver);
    private _routerUtilService = inject(RouterUtilService);
    private _document = inject(DOCUMENT);
    private _injector = inject(Injector);

    /** Whether the side navigation is opened. Supports two-way binding `[(open)]`, `openChange` emits when it is opened or closed internally. */
    readonly open = model(false);

    readonly itemAfterTemplate = input<TemplateRef<unknown> | null>(null);

    readonly sidemenuFooterTemplate = input<TemplateRef<unknown> | null>(null);

    readonly itemClick = output<PuiMetaRoute>();

    readonly noOverlay = input(false);

    readonly noHeader = input(false);

    /**
     * If `true`, populates the side menu by reading out the global route configuration.
     * Alternatively, the menu can be populated by passing in a custom `Routes` array.
     */
    readonly useRouterConfig = input<boolean | PuiMetaRoute[]>(false);

    readonly initialExpandedRoute = input<PuiMetaRoute | string | string[] | null>(null);

    /** Allows to customize the function, that is used to compare equality amongst route objects*/
    readonly routeComparableFn = input<((route: PuiMetaRoute<unknown>) => unknown) | null>(null);

    /** Allows to customize when an item should be marked active */
    readonly isRouteActiveFn = input<((route: PuiMetaRoute<unknown>, url: string) => boolean | null) | null>(null);

    readonly sidePaneComponents = viewChildren(PuiSideNavigationPaneComponent);

    private readonly _scrollContainerRef = viewChild<ElementRef<HTMLElement>>('scrollContainer');

    protected readonly className = computed(
        () =>
            `flex justify-start bg-overlay ${
                this.noOverlay() ? 'h-full' : 'fixed top-0 bottom-0 left-0 overflow-x-auto w-screen h-screen z-50'
            } ${this.open() ? 'opacity-100' : '!w-0 opacity-0 hidden'}`,
    );

    /** The current router url, updated after every navigation */
    private readonly _url = toSignal(
        this._router?.events.pipe(
            filter((ev): ev is NavigationEnd => ev instanceof NavigationEnd),
            map((ev) => ev.urlAfterRedirects),
        ) ?? of(null),
        { initialValue: this._router?.url ?? null },
    );

    /** The routes populating the menu */
    readonly routes = computed<PuiMetaRoutes>(() => {
        const useRouterConfig = this.useRouterConfig();
        if (Array.isArray(useRouterConfig)) {
            return useRouterConfig;
        }

        return useRouterConfig ? (this._router?.config ?? []) : [];
    });

    /** The route path of the current url, `null` if the menu is not populated from routes */
    private readonly _currentRoutePath = computed(() => {
        this._url();
        return this.useRouterConfig() ? this._getExpandedPathForCurrentRoute() : null;
    });

    /** The path of the expanded routes, follows the current url */
    readonly expandedPath = linkedSignal<PuiMetaRoute[] | null>(() => this._currentRoutePath());

    /** The route of the pane that is scrolled into view (relevant on small screens), follows the current url */
    readonly currentlyVisiblePaneRoute = linkedSignal<PuiMetaRoute | null>(
        () => this._currentRoutePath()?.slice(-1)[0] ?? null,
    );

    readonly isMobileBreakpoint = toSignal(
        this._breakpointObserver.observe(PUIBE_BREAKPOINT_MAX_W_LG).pipe(map((state) => state.matches)),
        { initialValue: this._breakpointObserver.isMatched(PUIBE_BREAKPOINT_MAX_W_LG) },
    );

    /** The currently opened nav panes */
    readonly openedSidePanes = computed<PuiSideNavigationPane[]>(() => {
        // Route params of the current url are part of the router links
        this._url();
        return this.open() ? this._traverseAndFlattenRoutes(this.routes(), { expandedPath: this.expandedPath() }) : [];
    });

    /** The nav pane that is focused, on small screens the other panes are collapsed */
    readonly activeSidePane = computed<PuiSideNavigationPane | undefined>(() =>
        this._getActivePane(this.openedSidePanes(), {
            expandedPath: this.expandedPath(),
            currentlyVisiblePaneRoute: this.currentlyVisiblePaneRoute(),
        }),
    );

    /** The localized titles of the routes in the opened panes, `switchMap` drops the title streams of previously opened panes */
    private readonly _localizedTitles = toSignal(
        toObservable(this.openedSidePanes).pipe(
            switchMap((panes) => {
                const titleService = this._titleService;
                const routes = panes.flatMap((pane) => [pane.route, ...this._collectDescendants(pane.route.children)]);
                if (!titleService || routes.length === 0) {
                    return of(new Map<PuiMetaRoute, string>());
                }

                return combineLatest(
                    routes.map((route): Observable<[PuiMetaRoute, unknown]> =>
                        titleService.getLocalizedTitleForRoute$(route).pipe(
                            startWith(route.title),
                            map((title) => [route, title]),
                        ),
                    ),
                ).pipe(
                    map(
                        (entries) =>
                            new Map(entries.map(([route, title]) => [route, typeof title === 'string' ? title : ''])),
                    ),
                );
            }),
        ),
        { initialValue: new Map<PuiMetaRoute, string>() },
    );

    constructor() {
        const unregister = this._shellService?.registerSideMenu((config) => this._openRoute(config));
        inject(DestroyRef).onDestroy(() => unregister?.());

        // Scrolls to the opened pane and prevents scrolling the page while the overlay is open
        effect((onCleanup) => {
            if (this.open() && !this.noOverlay()) {
                untracked(() => this._scrollToOpenedNavPane());
                this._document.body.style.overflow = 'hidden';
                onCleanup(() => this._document.body.style.removeProperty('overflow'));
            }
        });
    }

    /** The localized title of the route, falls back to the route title */
    protected title(route: PuiMetaRoute): string {
        return this._localizedTitles().get(route) ?? (typeof route.title === 'string' ? route.title : '');
    }

    canExpand(route: PuiMetaRoute) {
        if ((route.children?.length ?? 0) > 1) {
            return true;
        } else if (route.children?.length === 1) {
            return route.title !== route.children[0].title && route.path !== route.children[0].path;
        } else {
            return false;
        }
    }

    isExpanded(route: PuiMetaRoute, parents: PuiMetaRoute[], expandedPath?: PuiMetaRoute[] | null) {
        if (!this.canExpand(route)) {
            return false;
        }

        const pathToCheck = [...parents, route].filter((r) => r.path);
        const filteredExpandedPath = (expandedPath ?? this._getExpandedPath()).filter((r) => r.path);
        const expandedPathLink = filteredExpandedPath.map((r) => r.path).join('/');

        return pathToCheck.every(
            (r, i) =>
                filteredExpandedPath[i]?.path === r?.path || this._routeHasMatchingChildRedirects(r, expandedPathLink),
        );
    }

    isActiveRoute(route: PuiMetaRoute, parents: PuiMetaRoute[]) {
        // Re-evaluated after every navigation
        this._url();

        const routePath = this._getRouterLink([route, ...parents]).join('/');

        const isRouteActiveFn = this.isRouteActiveFn();
        if (isRouteActiveFn) {
            const isActive = isRouteActiveFn(route, routePath);
            if (isActive !== null) {
                return isActive;
            }
        }

        const currentHrefPath = getWindowHrefRelativePath();
        if (currentHrefPath === routePath) {
            return true;
        }

        if (route.data?.link?.href ?? (route.redirectTo && typeof route.redirectTo === 'string')) {
            const redirect = route.data?.link?.href ?? (route.redirectTo as string);

            if (redirect.startsWith('http')) {
                const currentAbsoluteHref = window.location.href.split('?')[0];
                return compareUrlWithWildcards(currentAbsoluteHref, redirect);
            } else {
                const relativeRedirect = getHrefRelativePath(redirect);
                return compareUrlWithWildcards(currentHrefPath, relativeRedirect);
            }
        }

        return false;
    }

    protected mergeParents(child: PuiMetaRoute | PuiMetaRoute[], parents: PuiMetaRoute[]) {
        return [...parents, ...(Array.isArray(child) ? child : [child])];
    }

    protected onOverlayClick() {
        if (!this.noOverlay()) {
            this.close();
        }
    }

    async onItemClick(child: PuiMetaRoute, ...parents: Array<PuiMetaRoute | PuiMetaRoute[]>) {
        this.itemClick.emit(child);

        if (this.canExpand(child)) {
            this.expandedPath.set([...parents.flatMap((p) => (Array.isArray(p) ? p : [p])), child]);
            await this._scrollToOpenedNavPane();
            this.currentlyVisiblePaneRoute.set(child);
        } else {
            const href = child.data?.link?.href ?? (child.redirectTo as string);
            if ((typeof child.redirectTo === 'string' && child.redirectTo.startsWith('http')) || child.data?.link) {
                const target = child.data?.link?.target;
                if (!target || target === '_self') {
                    window.location.href = href;
                } else {
                    window.open(href, target);
                }
            }

            this.close();
        }
    }

    // TODO (15196): Future Improvement: Add further keyboard navigation like arrow left to go back. Regarding accessiblity https://www.w3.org/WAI/ARIA/apg/patterns/menubar/#examples
    protected onEscape() {
        this.close();
    }

    onBack(pane: PuiSideNavigationPane) {
        const expandedPath = pane.parents?.length ? pane.parents : [];
        this.expandedPath.set(expandedPath);
        this.currentlyVisiblePaneRoute.set(expandedPath.slice(-1)[0] ?? null);

        // Focus the item that was the parent of the closed pane, once the panes are updated
        afterNextRender(
            () => {
                this.sidePaneComponents()
                    .filter((p) => p.open())
                    .slice(-1)[0]
                    ?.focusFirstItem(`[data-path="${pane.route.path}"]`);
            },
            { injector: this._injector },
        );
    }

    protected onOpenChange(open: boolean) {
        if (!open && !this.noOverlay()) {
            this.close();
        }
    }

    protected isLastPaneRoute(route: PuiMetaRoute) {
        const expandedPath = this.expandedPath();
        if (!expandedPath?.length) {
            return true;
        }

        const lastRoute = expandedPath.filter((p) => !!p.children?.length).slice(-1)[0];

        return (lastRoute?.path ?? '') === (route?.path ?? '');
    }

    close() {
        this.open.set(false);
        this.expandedPath.set([]);
    }

    private _openRoute(options: RequestOpenRouteInSideMenuConfig) {
        const expandedPathForCurrentRoute = this._getExpandedPathForCurrentRoute();
        const routePath = options.routePath;
        let expandedPath: PuiMetaRoute[];
        if (
            !options.disableExpandPathToCurrentUrl &&
            (routePath.length === 0 ||
                (expandedPathForCurrentRoute.length > routePath.length &&
                    routePath.every((r, i) => expandedPathForCurrentRoute[i].path === r.path)))
        ) {
            // In mobile view, open only the main panel by default, otherwise users could get confused to land on a sub-pane.
            // Otherwise the current route is the same but deeper than the requested route.
            expandedPath = routePath.length === 0 && this.isMobileBreakpoint() ? [] : expandedPathForCurrentRoute;
        } else {
            expandedPath = routePath;
        }

        this.expandedPath.set(expandedPath);
        this.currentlyVisiblePaneRoute.set(expandedPath.slice(-1)[0] ?? null);
        this.open.set(true);
    }

    private _getExpandedPathForCurrentRoute(): PuiMetaRoute<unknown>[] {
        if (!this._router) {
            return [];
        }
        const rawUrl = this._router.url;
        const url = rawUrl === '/' ? getWindowHrefRelativePath() : getHrefRelativePath(rawUrl);
        return this._routerUtilService.getRoutesForUrl(url, this.routes());
    }

    private _getRouteParams(): Params {
        if (!this._activatedRoute) {
            return {};
        }
        return collectRouteParams(this._activatedRoute.snapshot);
    }

    private _routeHasMatchingChildRedirects(r: PuiMetaRoute<unknown>, url: string): unknown {
        const routeParams = this._getRouteParams();
        url = this._routerUtilService.normalizeUrlForComparision(url, routeParams);

        return r?.data?.subChildrenAliasUrls?.some((linkAlias) =>
            compareUrlWithWildcards(
                url,
                linkAlias instanceof RegExp
                    ? linkAlias
                    : this._routerUtilService.normalizeUrlForComparision(linkAlias, routeParams),
            ),
        );
    }

    private _getActivePane(
        navPanes: PuiSideNavigationPane[],
        state: { expandedPath: PuiMetaRoute[] | null; currentlyVisiblePaneRoute: PuiMetaRoute | null },
    ): PuiSideNavigationPane | undefined {
        const routes = navPanes.map((pane) => pane.route);
        return (
            navPanes.find((pane, i) => this._isActivePane(navPanes, pane.route, routes.slice(0, i), state)) ??
            navPanes.slice(-1)[0]
        );
    }

    private _isActivePane(
        navPanes: PuiSideNavigationPane[],
        route: PuiMetaRoute,
        parents: PuiMetaRoute[],
        state: { expandedPath: PuiMetaRoute[] | null; currentlyVisiblePaneRoute: PuiMetaRoute | null },
    ) {
        if (navPanes.length === 1) {
            return true;
        }

        if (state.currentlyVisiblePaneRoute === route) {
            return true;
        }

        const expanded = state.expandedPath ?? this._getExpandedPath();
        if (expanded.length <= 1 && !parents.length) {
            return true;
        }

        return expanded.slice(-1).map(this._routeToComparable).includes(this._routeToComparable(route));
    }

    private _collectDescendants(routes: PuiMetaRoute[] | undefined): PuiMetaRoute[] {
        return (routes ?? []).flatMap((r) => [r, ...this._collectDescendants(r.children)]);
    }

    /**
     * Traverses the routes tree and returns a list representation of the currently opened nav-panes
     */
    private _traverseAndFlattenRoutes(
        routes: PuiMetaRoutes | undefined,
        state: {
            expandedPath: PuiMetaRoute[] | null;
        },
    ): PuiSideNavigationPane[] {
        /** Recursively filters the routes children to remove excluded items,
         * and computes the `pathFromRoot` property for the router link
         **/
        const transformChildRouteRec = (route: PuiMetaRoute, parents: PuiMetaRoute[]): PuiMetaRouteExt => {
            const routes = [...parents, route];
            const children = route.children
                ?.map((child) => transformChildRouteRec(child, routes))
                .filter((child) => !child.data?.sideNav?.excludeFromMenu && (child.title || child.children?.length));
            return {
                ...route,
                pathFromRoot: this._getRouterLinkIfNoChildren(routes, children),
                children,
            };
        };

        const getNavPanesRec = (routes: PuiMetaRoutes | undefined, parents: PuiMetaRoutes): PuiSideNavigationPane[] => {
            return (routes ?? [])
                .filter(
                    (child) =>
                        !child.data?.sideNav?.excludeFromMenu &&
                        child.children?.length &&
                        child.children.some(
                            (subchild) =>
                                !subchild.data?.sideNav?.excludeFromMenu &&
                                (subchild.title || subchild.children?.length),
                        ) &&
                        (parents.length === 0 || this.isExpanded(child, parents, state.expandedPath)),
                )
                .flatMap((child) => {
                    const children = getNavPanesRec(child.children, [...parents, child]) ?? [];
                    if (!child.title && child.path === '' && children?.length) {
                        // automaticly expand empty path children with no title
                        return children;
                    } else {
                        const transformedRoute = transformChildRouteRec(child, parents);

                        // Only return the new route if it actually has any (non-excluded) children
                        if (transformedRoute.children?.length) {
                            return [
                                {
                                    route: transformedRoute,
                                    parents,
                                    comparableKey: this._routeToComparable(child),
                                },
                                ...children,
                            ];
                        } else {
                            return children;
                        }
                    }
                });
        };

        return routes && routes.length > 0 ? getNavPanesRec([{ children: routes }], []) : [];
    }

    private _getRouterLinkIfNoChildren(routes: PuiMetaRoute[], children: PuiMetaRoute[] | undefined) {
        if (!routes?.length) {
            return null;
        }

        const edge = routes.slice(-1)[0];
        if (!children || children.length === 0) {
            return this._getRouterLink(routes);
        } else if (children.length === 1 && children[0].title === edge.title) {
            // Special case, parent route has only one same-titled child, we merge them into one
            return this._getRouterLink([...routes, children[0]]);
        } else {
            return null;
        }
    }

    private _getRouterLink(routes: PuiMetaRoute[]) {
        return routes
            .flatMap((r) => applyUrlParams(r.path, this._getRouteParams())?.split('/') ?? [])
            .filter((p, i) => i === 0 || !!p);
    }

    /**
     * Scrolls to the furthest to the right open nav pane, after the pane animation
     *
     * @returns Promise of `true` if successfully scrolled to the nav pane
     */
    private _scrollToOpenedNavPane(): Promise<boolean> {
        return new Promise((resolve) => {
            setTimeout(() => {
                this._scrollContainerRef()?.nativeElement.scrollTo?.({ top: 0 });
                const navPane = this.sidePaneComponents()
                    .filter((p) => p.open())
                    .slice(-1)[0];

                if (navPane) {
                    navPane.scrollIntoView();

                    // Also focus the first item in the scrolled-to nav-pane
                    navPane.focusFirstItem();
                    resolve(true);
                } else {
                    resolve(false);
                }
            }, 225);
        });
    }

    private _getExpandedPath(): PuiMetaRoute[] {
        const expandedPath = this.expandedPath();
        const initialExpandedRoute = this.initialExpandedRoute();
        if (expandedPath?.length) {
            return expandedPath;
        } else if (initialExpandedRoute) {
            if (typeof initialExpandedRoute === 'string') {
                return this._router?.config.filter((r) => r.path?.startsWith(initialExpandedRoute)) ?? [];
            } else if (Array.isArray(initialExpandedRoute)) {
                return this._stringPathToRoutes(initialExpandedRoute);
            } else if ('path' in initialExpandedRoute) {
                return [initialExpandedRoute];
            }
        }

        return [];
    }

    private _stringPathToRoutes(path: string[]): PuiMetaRoute[] {
        return path.reduce<{ config: PuiMetaRoute[]; path: PuiMetaRoute[] }>(
            (current, path) => {
                const match = current.config.find((r) => r.path === path);
                if (match) {
                    if (match.children?.length) {
                        return { config: match.children, path: [...current.path, match] };
                    } else if (path === '') {
                        return { config: current.config, path: [...current.path, match] };
                    } else {
                        return { config: [], path: [...current.path, match] };
                    }
                } else {
                    return current;
                }
            },
            { config: this._router?.config ?? [], path: [] },
        ).path;
    }

    /**
     * Route objects might not be the same instance, or even a stripped down information object.
     * This method creates a string version, that can be used for equality comparisions
     */
    private _routeToComparable = (r: PuiMetaRouteExt): string => {
        const routeComparableFn = this.routeComparableFn();
        const obj: unknown = routeComparableFn
            ? routeComparableFn(r)
            : { path: r?.path, title: r?.title, data: r?.data };
        return obj ? JSON.stringify(obj) : '';
    };
}

import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ActivatedRouteSnapshot, NavigationEnd, Router } from '@angular/router';
import { TitleService } from '@nexplore/practices-ui';
import { TranslateService } from '@ngx-translate/core';
import { Observable, combineLatest, filter, map, of, startWith, switchMap } from 'rxjs';
import { RouterUtilService } from '../router-util.service';
import { PuiMetaRoute, PuiMetaRoutes } from '../side-navigation/side-navigation.interface';
import { getHrefRelativePath, getWindowHrefRelativePath, PuiMetaRouteMatch } from '../util/router.utils';
import { compareUrlWithWildcards } from '../util/utils';
import { PuiBreadcrumbItemComponent } from './item/breadcrumb-item.component';

type PuiBreadcrumb = { route: PuiMetaRouteMatch & { active: boolean }; title: string | null };

@Component({
    selector: 'pui-breadcrumb',
    templateUrl: './breadcrumb.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiBreadcrumbItemComponent],
    host: {
        class: 'pui-breadcrumb',
        role: 'navigation',
        '[attr.aria-label]': 'ariaLabel',
    },
})
export class PuiBreadcrumbComponent {
    private router = inject(Router, { optional: true });
    private activatedRoute = inject(ActivatedRoute, { optional: true });
    private titleService = inject(TitleService, { optional: true });
    private translate = inject(TranslateService, { optional: true });
    private routerUtilService = inject(RouterUtilService);

    protected readonly ariaLabel: string =
        this.translate?.instant('Practices.Labels_Navigation_Breadcrumbs') ?? 'Breadcrumbs';

    readonly useRouterConfig = input<boolean | PuiMetaRoutes>();

    readonly alwaysShowHome = input<boolean>();

    readonly hideCurrentlyActiveItem = input<boolean>();

    /** The custom routes passed via `useRouterConfig`, `null` if the global router configuration is used */
    readonly routerConfig = computed(() => {
        const useRouterConfig = this.useRouterConfig();
        return typeof useRouterConfig === 'object' ? useRouterConfig : null;
    });

    private readonly _navigationEnd = toSignal(
        this.router?.events.pipe(filter((ev): ev is NavigationEnd => ev instanceof NavigationEnd)) ?? of(null),
    );

    /** The route path for the current url */
    private readonly _routePath = computed(() => {
        this._navigationEnd();
        return this.router && this.useRouterConfig() ? this.getRoutePath(this.routerConfig()) : [];
    });

    /**
     * The breadcrumbs for the current url, with their (localized) titles.
     * `switchMap` drops the title streams of the previous url, `combineLatest` keeps all titles of the path up to date.
     */
    protected readonly breadcrumbs = toSignal(
        toObservable(this._routePath).pipe(
            // Keep the previous breadcrumbs while no route matches
            filter((routes) => routes.length > 0),
            switchMap((routes) =>
                combineLatest(
                    routes.map((route) =>
                        this.getLocalizedTitle$(route).pipe(
                            startWith(null),
                            map((title): PuiBreadcrumb => ({ route, title: title ?? null })),
                        ),
                    ),
                ),
            ),
        ),
        { initialValue: [] },
    );

    private getRoutePath(routerConfig: PuiMetaRoutes | null) {
        const rootSnapshot = this.activatedRoute?.snapshot.root as ActivatedRouteSnapshot;
        const routesForCurrentUrl = this.routerUtilService.getSegmentsForActivatedRouteSnapshot(
            rootSnapshot,
            routerConfig ?? undefined,
        );

        // Filter out excluded routes and duplicates
        return (routesForCurrentUrl as PuiMetaRouteMatch[])
            .filter((r) => !r.data?.breadcrumb?.excludeFromBreadcrumb)
            .reduce(
                (arr: PuiMetaRouteMatch[], r) => [
                    ...arr,
                    ...(!arr.some(
                        (r2) =>
                            this.getRouteTitleKey(r2) === this.getRouteTitleKey(r) &&
                            (r2.pathFromRoot === r.pathFromRoot ||
                                (!!r?.data?.link?.href && r2.data?.link?.href === r.data?.link?.href)),
                    )
                        ? [r]
                        : []),
                ],
                [] as PuiMetaRouteMatch[],
            )
            .map((r) => ({
                ...r,
                active: this.isActiveRoute(r),
            }));
    }

    private getLocalizedTitle$(r: PuiMetaRouteMatch): Observable<string | null | undefined> {
        const title = r.data?.breadcrumb?.title ?? (r.title as string);
        if (this.titleService) {
            // Add the search query to the path
            const query = location.search;
            const relativeUrl = r.pathFromRoot + query;

            // TODO: There is an edge case, if both a parent route and a child route have their own url-params, the breadcrumb title may no longer be found for the parent.
            const fallbackAliasUrls = [
                r.pathFromRoot, // Fallback 1: Search for url without query params
                getHrefRelativePath(r.data?.link?.href, { includeQuery: true }), // Fallback 2: Search for redirect link
            ].filter((url): url is string => !!url);

            return this.titleService.getLocalizedBreadcrumbTitleForRoute$(relativeUrl, title, {
                fallbackAliasUrls,
            });
        } else {
            return of(title);
        }
    }

    protected isHomePath(route: PuiMetaRouteMatch): boolean {
        const path = route.pathFromRoot ?? route.path;
        return path === '/' || path === '';
    }

    private isActiveRoute(route: PuiMetaRouteMatch) {
        const url = route.pathFromRoot;
        const currentHrefPath = getWindowHrefRelativePath();

        if (currentHrefPath === url) {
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

    private getRouteTitleKey(r: PuiMetaRoute) {
        const data: unknown = (r as unknown as { data?: unknown }).data;
        if (data && typeof data === 'object' && 'breadcrumb' in data) {
            const breadcrumb = (data as { breadcrumb?: { title?: string } }).breadcrumb;
            return breadcrumb?.title ?? (r.title as string);
        }
        return r.title as string;
    }
}

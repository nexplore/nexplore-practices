import { A11yModule } from '@angular/cdk/a11y';
import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, booleanAttribute, computed, inject, input } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { PuiIconArrowBreadcrumbComponent } from '../../icons/icon-arrow-breadcrumb.component';
import { PuiIconHomeComponent } from '../../icons/icon-home.component';
import { PuiShellService } from '../../shell/shell.service';
import { PuiMetaRoutes } from '../../side-navigation/side-navigation.interface';

@Component({
    selector: 'pui-breadcrumb-item',
    templateUrl: './breadcrumb-item.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        TranslateModule,
        PuiIconHomeComponent,
        PuiIconArrowBreadcrumbComponent,
        RouterLink,
        RouterLinkActive,
        NgTemplateOutlet,
        A11yModule,
    ],
    host: {
        role: 'listitem',
        class: 'flex gap-3 items-center group text-sm fill-muted-foreground-solid',
    },
})
export class PuiBreadcrumbItemComponent {
    private router = inject(Router, { optional: true });
    private shellService = inject(PuiShellService, { optional: true });

    protected readonly classNamesHomeIcon = 'mb-0.5 h-5 w-5 inline-flex items-center';

    protected readonly classNamesAnchor = 'text-sm gap-1 flex items-center no-underline hover:fill-surface-foreground';

    protected readonly classNamesFallback = 'text-muted-foreground-solid text-sm flex items-center no-underline';

    protected readonly classNamesActive =
        'font-normal text-muted-foreground-solid hover:cursor-text hover:text-muted-foreground-solid';

    readonly routerLink = input<string | string[] | undefined>('');

    readonly routerConfig = input<PuiMetaRoutes | null>(null);

    /** If true, then on click, will open the side-navigation instead of navigating to the link */
    readonly shouldOpenSideNav = input(false, { transform: booleanAttribute });

    readonly active = input(false);

    readonly href = input<string | null | undefined>(null);

    readonly target = input<string | null | undefined>(null);

    readonly rel = input<string | null | undefined>(null);

    readonly hasHomeIcon = input<boolean | null>(null);

    /** @internal For debugging and diagnostics only (Angular Dev tools) */
    readonly data = input<unknown>(undefined);

    protected readonly renderType = computed(() => {
        const routerLink = this.routerLink();
        if (this.shouldOpenSideNav()) {
            return 'sideNav';
        } else if (this.href()) {
            return 'anchor';
        } else if (routerLink || routerLink === '') {
            return 'routerLink';
        }
        return 'default';
    });

    protected readonly isHome = computed(() => {
        const hasHomeIcon = this.hasHomeIcon();
        if (hasHomeIcon !== null && hasHomeIcon !== undefined) {
            return hasHomeIcon;
        }

        const routerLink = this.routerLink();
        if (routerLink instanceof Array) {
            const tree = this.router?.createUrlTree(routerLink);
            if (tree) {
                return tree.toString() === '/';
            } else {
                return routerLink.length === 0;
            }
        }
        return routerLink === '/';
    });

    protected openSidenav() {
        if (!this.shellService) {
            console.error('pui-breadcrumbs: Cannot call `openRouteInSideMenu` as PuiShellService not available!');
        } else {
            this.shellService.openRouteInSideMenu({
                routerLink: this.href() ?? this.routerLink() ?? '',
                routerConfig: this.routerConfig() ?? undefined,
                disableExpandPathToCurrentUrl: true,
            });
        }
    }
}

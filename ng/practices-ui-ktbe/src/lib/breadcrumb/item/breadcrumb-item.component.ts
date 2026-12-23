import { NgClass, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, HostBinding, Input, Optional } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { PuibeIconArrowBreadcrumbComponent } from '../../icons/icon-arrow-breadcrumb.component';
import { PuibeIconHomeComponent } from '../../icons/icon-home.component';
import { IconSize } from '../../icons/icon.interface';
import { PuibeShellService } from '../../shell/shell.service';
import { PuibeMetaRoutes } from '../../side-navigation/side-navigation.interface';
import { A11yModule } from '@angular/cdk/a11y';

@Component({
    standalone: true,
    selector: 'puibe-breadcrumb-item',
    templateUrl: './breadcrumb-item.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        NgClass,
        TranslatePipe,
        PuibeIconHomeComponent,
        PuibeIconArrowBreadcrumbComponent,
        RouterLink,
        RouterLinkActive,
        NgTemplateOutlet,
        A11yModule,
    ],
})
export class PuibeBreadcrumbItemComponent {
    public readonly IconSize = IconSize;

    @HostBinding('attr.role')
    public readonly role = 'listitem';

    @HostBinding('class')
    public readonly className = 'flex gap-3 items-center group text-small  fill-dark-gray-50-solid ';

    public readonly classNamesHomeIcon = 'mb-0.5 h-5 w-5 inline-flex items-center';

    public readonly classNamesAnchor = 'text-small gap-1 flex items-center no-underline hover:fill-black';

    public readonly classNamesFallback = 'text-dark-gray-50-solid text-small flex items-center no-underline';

    public readonly classNamesActive =
        'font-normal text-dark-gray-50-solid hover:cursor-text hover:text-dark-gray-50-solid';

    @Input()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: routerLink input type (like Angular's RouterLink commands), see #161
    public routerLink: string | any[];

    @Input()
    public routerConfig: PuibeMetaRoutes;

    /** If true, then on click, will open the side-navigation instead of navigating to the link */
    @Input()
    public shouldOpenSideNav: boolean;

    @Input()
    public active: boolean;

    @Input()
    public href: string;

    @Input()
    public target: string;

    @Input()
    public rel: string;

    @Input()
    public hasHomeIcon: boolean;

    /** @internal For debugging and diagnostics only (Angular Dev tools) */
    @Input()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: route data of an exported component, see #161
    public data: any;

    public get renderType() {
        if (this.shouldOpenSideNav) {
            return 'sideNav';
        } else if (this.href) {
            return 'anchor';
        } else if (this.routerLink || this.routerLink === '') {
            return 'routerLink';
        }
        return 'default';
    }

    constructor(
        @Optional() private router: Router,
        @Optional() public readonly shellService: PuibeShellService
    ) {}

    public get isHome() {
        if (this.hasHomeIcon !== undefined) {
            return this.hasHomeIcon;
        }

        if (this.routerLink instanceof Array) {
            const tree = this.router?.createUrlTree(this.routerLink);
            if (tree) {
                return tree.toString() === '/';
            } else {
                return this.routerLink.length === 0;
            }
        }
        return this.routerLink === '/';
    }

    public openSidenav() {
        if (!this.shellService) {
            console.error('puibe-breadcrumbs: Cannot call `openRouteInSideMenu` as PuibeShellService not available!');
        } else {
            this.shellService.openRouteInSideMenu({
                routerLink: this.href ?? this.routerLink,
                routerConfig: this.routerConfig,
                disableExpandPathToCurrentUrl: true,
            });
        }
    }
}

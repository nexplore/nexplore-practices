import { DomPortal, PortalModule } from '@angular/cdk/portal';
import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    TemplateRef,
    computed,
    inject,
    input,
    model,
    output,
    viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslateModule } from '@ngx-translate/core';
import { PuiSideNavigationComponent } from '../side-navigation/side-navigation.component';
import { PuiHeaderLogoComponent } from './header-logo.component';

import { BreakpointObserver, LayoutModule } from '@angular/cdk/layout';
import { Routes } from '@angular/router';
import { map } from 'rxjs/operators';
import { PuiObserveSizeDirective } from '../../lib/util/observe-size.directive';
import { PuiIconHamburgerComponent } from '../icons/icon-hamburger.component';
import { PuiShellService } from '../shell/shell.service';
import { PuiMetaRoute } from '../side-navigation/side-navigation.interface';
import { PUIBE_BREAKPOINT_MAX_W_LG } from '../util/constants';
import { PuiHeaderMobileMenuItemDirective } from './header-mobile-menu-item.directive';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-header',
    templateUrl: './header.component.html',
    imports: [
        TranslateModule,
        PuiSideNavigationComponent,
        PuiHeaderLogoComponent,
        PortalModule,
        LayoutModule,
        PuiIconHamburgerComponent,
        PuiHeaderMobileMenuItemDirective,
        PuiObserveSizeDirective,
    ],
    host: { class: 'pui-header' },
})
export class PuiHeaderComponent {
    private breakpointObserver = inject(BreakpointObserver);
    private shellService = inject(PuiShellService);

    readonly logoLink = input('/');

    /** Url of the logo image. No image is rendered if empty. */
    readonly logoImage = input('');

    readonly logoCaption = input('');

    readonly logoAltTitle = input('');

    /** Whether the side navigation is opened. Supports two-way binding `[(openSideNav)]`, `openSideNavChange` emits when it is opened or closed internally. */
    readonly openSideNav = model(false);

    /**
     * If `true`, populates the side menu by reading out the global route configuration.
     * Alternatively, the menu can be populated by passing in a custom `Routes` object.
     * If `false`, the side menu has to be manually populated (Using [puiSideNavigation] selector)
     */
    readonly routerConfig = input<boolean | Routes>(true);

    /** Allows to customize the function, that is used to compare equality amongst route objects. By default, a partial subset of the route object is used. The result of this function is always JSON-serialized.*/
    readonly routeComparableFn = input<((route: PuiMetaRoute<unknown>) => unknown) | null>(null);

    /**
     * If `true`, the gap between the main menu items will be smaller, allowing for more items to fit.
     */
    readonly narrowMainMenu = input(false);

    /**
     * Allows to define a custom template that will be rendered for each item in the side navigation.
     *
     * Example:
     * ```html
     * <pui-header [sidemenuItemAfterTemplate]="sidemenuItemAfterTemplate">
     * ...
     * <!-- `item` is the `PuiMetaRoute` object from the routeConfig -->
     * <ng-template #sidemenuItemAfterTemplate let-item let-size="size">
     *   <pui-icon-enumeration
     *       class="ml-1 align-middle"
     *       [size]="size ?? IconSize.S"
     *       *ngIf="item.data.numberOfNotifications || item.data.numberOfErrors"
     *       [color]="item.data.numberOfErrors ? 'red' : 'bgdark'"
     *       [ariaLabel]="(item.data.numberOfErrors ? 'Labels.HasNumberOfErrors' : 'Labels.HasNumberOfNotifications') | translate
     *       "
     *       >{{
     *           item.data.numberOfErrors || item.data.numberOfNotifications || 0
     *       }}</pui-icon-enumeration
     *   >
     * </ng-template>
     * ```
     */
    readonly sidemenuItemAfterTemplate = input<TemplateRef<unknown> | null>(null);

    /**
     * Allows to define a custom footer template to be rendered inside the sidemenu (only visible in mobile view).
     *
     * Example:
     * ```html
     * <pui-header [sidemenuFooterTemplate]="sideNavFooterTemplate">
     * ...
     * <ng-template #sideNavFooterTemplate>
     *     <pui-sidenav-footer>
     *         <a puiFooterMenuItem>
     *             <pui-icon-login class="mr-1 inline-block w-5"></pui-icon-login>
     *             Login
     *         </a>
     *
     *         <div puiFooterMenuItem>
     *             <span>Mandat:</span>
     *             <select class="cursor-pointer font-bold">
     *                 <option>Mandat 1</option>
     *                 <option>Mandat 2</option>
     *             </select>
     *         </div>
     *
     *         <button
     *             type="button"
     *             puiFooterLanguageMenuItem
     *             [language]="language"
     *             *ngFor="let language of availableLanguages"
     *             (languageChanged)="onLanguageChange($event)"
     *             [isActive]="isLanguageActive(language)"
     *         >
     *             {{ language }}
     *         </button>
     *
     *         <span puiFooterCopyright>© 2025 - Nexplore</span>
     *     </pui-sidenav-footer>
     * </ng-template>
     * ```
     */
    readonly sidemenuFooterTemplate = input<TemplateRef<unknown> | null>(null);

    readonly sideNavItemClick = output<PuiMetaRoute>();

    private readonly _headerLogoWrapper = viewChild<ElementRef<HTMLElement>>('headerLogoWrapper');

    /** Moves the logo into the side navigation while it is open */
    protected readonly headerLogoWrapperPortal = computed(() => {
        const headerLogoWrapper = this._headerLogoWrapper();
        return headerLogoWrapper ? new DomPortal(headerLogoWrapper) : null;
    });

    protected readonly isMobileBreakpoint = toSignal(
        this.breakpointObserver.observe(PUIBE_BREAKPOINT_MAX_W_LG).pipe(map((state) => state.matches)),
        { initialValue: false },
    );

    protected onClickHamburgerMenu() {
        // Open current route by default
        this.shellService.openRouteInSideMenu({ routePath: [] });
    }

    protected onClickLogoLink() {
        this.openSideNav.set(false);
    }
}

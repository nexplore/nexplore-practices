import { Directive, DoCheck, ElementRef, HostBinding, Input, OnDestroy, OnInit, Renderer2 } from '@angular/core';
import { DestroyService } from '@nexplore/practices-ui';
import { TranslateService } from '@ngx-translate/core';
import { takeUntil } from 'rxjs';

import { MenuItemRouterLink, MenuItemRouterLinkActiveOptions, MenuItemService } from '../menu-item.service';
import {
    createScreenReaderTextElement,
    removeParentElementFromDom,
    setScreenReaderText,
    wrapHostWithListItemElement,
} from '../util/menu-item-utils';
import { setHostClassNames } from '../util/utils';

const classNames =
    'puibe-header-main-menu-item cursor-pointer leading-normal no-underline outline-hidden hover:text-black after:block after:border-b-2';
const smallClassNames = 'font-normal text-base h-6';
const bigClassNames = 'font-light text-h4 mb-1 h-9';
const inactiveClassNames =
    'after:scale-x-0 after:transition-all after:duration-150 after:ease-in-out hover:after:scale-x-100 focus:after:scale-x-100 active:after:scale-x-100';
const activeClassNames = 'after:scale-x-100 after:border-red';
const iconClassNames = 'hover:animate-pop focus:animate-pop';
const bigIconClassNames = 'w-8 h-8';
const smallIconClassNames = 'w-6 h-6';
const withoutAnimationClassNames = 'after:border-b-0';

@Directive({
    standalone: true,
    selector: 'a[puibeHeaderMainMenuItem], button[puibeHeaderMainMenuItem]',
    providers: [DestroyService, MenuItemService],
})
export class PuibeHeaderMainMenuItemDirective implements OnInit, DoCheck, OnDestroy {
    @HostBinding('class')
    public className: string = classNames;

    /** Link of the item. With Angular's `RouterLink` on the same element, its URL is used for the active state. */
    @Input()
    public set routerLink(value: MenuItemRouterLink) {
        this._menuItemService.setRouterLink(value);
    }

    /** Marks the item as active for this URL, without Angular's `RouterLink`. Takes precedence over `routerLink`. */
    @Input()
    public set navLink(value: MenuItemRouterLink) {
        this._menuItemService.setNavLink(value);
    }

    @Input()
    public set routerLinkActiveOptions(value: MenuItemRouterLinkActiveOptions) {
        this._menuItemService.setRouterLinkActiveOptions(value);
    }

    /** Options for `navLink`. Takes precedence over `routerLinkActiveOptions`. */
    @Input()
    public set navLinkActiveOptions(value: MenuItemRouterLinkActiveOptions) {
        this._menuItemService.setNavLinkActiveOptions(value);
    }

    @Input()
    public set isActive(value: boolean) {
        this._menuItemService.setIsActive(value);
    }

    @Input()
    public set withAnimation(value: boolean) {
        this._withAnimation = value;
        this._reapplyClassNames();
    }
    public get withAnimation(): boolean {
        return this._withAnimation;
    }
    private _withAnimation = true;

    /** Last emitted active state, to re-apply the classes when a styling input changes. */
    private _isActive: boolean | null = null;

    @Input()
    public set isSmall(value: boolean) {
        this._isSmall = value;
        this._reapplyClassNames();
    }
    public get isSmall(): boolean {
        return this._isSmall;
    }
    private _isSmall = false;

    @Input()
    public set isIcon(value: boolean) {
        this._isIcon = value;
        this._reapplyClassNames();
    }
    public get isIcon(): boolean {
        return this._isIcon;
    }
    private _isIcon = false;

    private screenReaderTextElement: HTMLSpanElement;
    /** The `li` wrapper, set once the host is wrapped. */
    private _listItem: HTMLLIElement | null = null;
    private _listItemHeightClassName: string | null = null;

    constructor(
        private _destroy$: DestroyService,
        private _menuItemService: MenuItemService,
        private _elementRef: ElementRef,
        private _renderer: Renderer2,
        private _translate: TranslateService
    ) {}

    public ngOnInit(): void {
        wrapHostWithListItemElement(this._elementRef, this._renderer, 'inline-block').then((listItem) => {
            this._listItem = listItem;
            this._setListItemClassNames();
        });
        this.screenReaderTextElement = createScreenReaderTextElement(this._elementRef, this._renderer);

        this._menuItemService.routerLinkActive$.pipe(takeUntil(this._destroy$)).subscribe((isActive) => {
            this._isActive = isActive;
            setScreenReaderText(isActive, this.screenReaderTextElement, this._translate);
            this.setClassNames(isActive);
        });
    }

    public ngDoCheck(): void {
        this._menuItemService.checkAngularRouterLink();
    }

    public ngOnDestroy(): void {
        removeParentElementFromDom(this._elementRef, this._renderer);
    }

    /** Sets the height of the `li` wrapper of an icon, once the host is wrapped. */
    private _setListItemClassNames() {
        if (!this._listItem) {
            return;
        }
        const heightClassName = this.isIcon ? (this.isSmall ? 'h-6' : 'h-8') : null;
        if (heightClassName === this._listItemHeightClassName) {
            return;
        }
        // Only the class set here is removed, as an existing `li` may have its own classes.
        if (this._listItemHeightClassName) {
            this._listItem.classList.remove(this._listItemHeightClassName);
        }
        if (heightClassName) {
            this._listItem.classList.add(heightClassName);
        }
        this._listItemHeightClassName = heightClassName;
    }

    /** Re-applies the classes after a styling input changed, once the active state is known. */
    private _reapplyClassNames() {
        this._setListItemClassNames();
        if (this._isActive != null) {
            this.setClassNames(this._isActive);
        }
    }

    private setClassNames(isActive: boolean) {
        setHostClassNames(
            {
                [smallClassNames]: !this.isIcon && this.isSmall,
                [bigClassNames]: !this.isIcon && !this.isSmall,
                [activeClassNames]: isActive,
                [inactiveClassNames]: !isActive,
                [iconClassNames]: this.isIcon,
                [smallIconClassNames]: this.isIcon && this.isSmall,
                [bigIconClassNames]: this.isIcon && !this.isSmall,
                [withoutAnimationClassNames]: !this.withAnimation,
            },
            this._elementRef
        );
    }
}

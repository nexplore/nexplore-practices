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

const className =
    'puibe-header-service-menu-item text-small leading-normal font-sans font-normal no-underline h-4 my-0 outline-hidden after:block after:content hover:text-black';
const activeClassNames = 'after:border-red after:scale-x-100';
const inactiveClassNames =
    'after:border-black after:scale-x-0 after:transition-transform after:duration-100 after:ease-in-out hover:after:scale-x-100 focus:after:scale-x-100 active:after:scale-x-100';
const withoutAnimationClassNames = 'after:border-b-0';
const withAnimationClassNames = 'after:border-b-2';

@Directive({
    standalone: true,
    selector: '[puibeHeaderServiceMenuItem]',
    providers: [DestroyService, MenuItemService],
})
export class PuibeHeaderServiceMenuItemDirective implements OnInit, DoCheck, OnDestroy {
    @HostBinding('class')
    public className = className;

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
        if (this._isActive != null) {
            this.setClassNames(this._isActive);
        }
    }
    public get withAnimation(): boolean {
        return this._withAnimation;
    }
    private _withAnimation = true;

    /** Last emitted active state, to re-apply the classes when a styling input changes. */
    private _isActive: boolean | null = null;

    private screenReaderTextElement: HTMLSpanElement;

    constructor(
        private _destroy$: DestroyService,
        private _menuItemService: MenuItemService,
        private _elementRef: ElementRef,
        private _renderer: Renderer2,
        private _translate: TranslateService
    ) {}

    public ngOnInit(): void {
        wrapHostWithListItemElement(this._elementRef, this._renderer, 'inline-block');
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

    private setClassNames(isActive: boolean) {
        setHostClassNames(
            {
                [withAnimationClassNames]: this.withAnimation,
                [withoutAnimationClassNames]: !this.withAnimation,
                [inactiveClassNames]: this.withAnimation && !isActive,
                [activeClassNames]: this.withAnimation && isActive,
            },
            this._elementRef
        );
    }
}

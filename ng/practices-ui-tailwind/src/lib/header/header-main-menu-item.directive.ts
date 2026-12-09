import {
    Directive,
    ElementRef,
    HostBinding,
    OnDestroy,
    OnInit,
    Renderer2,
    computed,
    inject,
    input,
} from '@angular/core';
import { IsActiveMatchOptions } from '@angular/router';
import { DestroyService } from '@nexplore/practices-ui';
import { TranslateService } from '@ngx-translate/core';
import { takeUntil } from 'rxjs';

import { MenuItemService, connectMenuItemInputs } from '../menu-item.service';
import {
    createScreenReaderTextElement,
    removeParentElementFromDom,
    setScreenReaderText,
    wrapHostWithListItemElement,
} from '../util/menu-item-utils';
import { setHostClassNames } from '../util/utils';

const classNames =
    'cursor-pointer inline-block leading-normal no-underline outline-hidden hover:text-black after:block after:border-b-2';
const smallClassNames = 'font-normal text-base h-6';
const bigClassNames = 'font-light text-h4 mb-1 h-9';
const inactiveClassNames =
    'after:scale-x-0 after:transition-all after:duration-150 after:ease-in-out hover:after:scale-x-100 focus:after:scale-x-100 active:after:scale-x-100';
const activeClassNames = 'after:scale-x-100 after:border-brand';
const iconClassNames = 'hover:animate-pop focus:animate-pop';
const bigIconClassNames = 'w-8 h-8';
const smallIconClassNames = 'w-6 h-6';
const withoutAnimationClassNames = 'after:border-b-0';

@Directive({
    selector: 'a[puiHeaderMainMenuItem], button[puiHeaderMainMenuItem]',
    providers: [DestroyService, MenuItemService],
})
export class PuiHeaderMainMenuItemDirective implements OnInit, OnDestroy {
    private _destroy$ = inject(DestroyService);
    private _menuItemService = inject(MenuItemService);
    private _elementRef = inject(ElementRef);
    private _renderer = inject(Renderer2);
    private _translate = inject(TranslateService);

    @HostBinding('class')
    className: string = classNames;

    readonly routerLink = input<string | null>();

    /** Alias for `routerLink` */
    readonly navLink = input<string | null>();

    readonly routerLinkActiveOptions = input<IsActiveMatchOptions>();

    /** Alias for `routerLinkActiveOptions` */
    readonly navLinkActiveOptions = input<IsActiveMatchOptions>();

    readonly isActive = input<boolean | null>();

    /** The effective router link, either from `navLink` or `routerLink` */
    protected readonly effectiveRouterLink = computed(() => this.navLink() ?? this.routerLink());

    constructor() {
        connectMenuItemInputs(this._menuItemService, {
            routerLink: this.effectiveRouterLink,
            routerLinkActiveOptions: computed(() => this.navLinkActiveOptions() ?? this.routerLinkActiveOptions()),
            isActive: this.isActive,
        });
    }

    readonly withAnimation = input(true);

    readonly isSmall = input(false);

    readonly isIcon = input(false);

    private screenReaderTextElement: HTMLSpanElement | null = null;
    private _activeSub: import('rxjs').Subscription | null = null;

    ngOnInit(): void {
        const liClassNames = ['inline-block'].concat(this.isIcon() ? (this.isSmall() ? ['h-6'] : ['h-8']) : []);
        wrapHostWithListItemElement(this._elementRef, this._renderer, ...liClassNames);
        this.screenReaderTextElement = createScreenReaderTextElement(this._elementRef, this._renderer);

        this._activeSub = this._menuItemService.routerLinkActive$
            .pipe(takeUntil(this._destroy$))
            .subscribe((isActive) => {
                if (this.screenReaderTextElement) {
                    setScreenReaderText(isActive, this.screenReaderTextElement, this._translate);
                }
                this.setClassNames(isActive);
            });
    }

    ngOnDestroy(): void {
        removeParentElementFromDom(this._elementRef, this._renderer);
        this._activeSub?.unsubscribe();
    }

    private setClassNames(isActive: boolean) {
        setHostClassNames(
            {
                [smallClassNames]: !this.isIcon() && this.isSmall(),
                [bigClassNames]: !this.isIcon() && !this.isSmall(),
                [activeClassNames]: isActive,
                [inactiveClassNames]: !isActive,
                [iconClassNames]: this.isIcon(),
                [smallIconClassNames]: this.isIcon() && this.isSmall(),
                [bigIconClassNames]: this.isIcon() && !this.isSmall(),
                [withoutAnimationClassNames]: !this.withAnimation(),
            },
            this._elementRef,
        );
    }
}

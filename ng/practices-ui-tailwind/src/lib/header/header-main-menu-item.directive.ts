import {
    Directive,
    ElementRef,
    OnDestroy,
    OnInit,
    Renderer2,
    computed,
    effect,
    inject,
    input,
    signal,
} from '@angular/core';
import { IsActiveMatchOptions } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';

import { menuItemActive } from '../menu-item.service';
import {
    createScreenReaderTextElement,
    removeParentElementFromDom,
    setScreenReaderText,
    wrapHostWithListItemElement,
} from '../util/menu-item-utils';

const classNames =
    'cursor-pointer inline-block leading-normal no-underline outline-hidden hover:text-surface-foreground after:block after:border-b-2';
const smallClassNames = 'font-normal text-base h-6';
const bigClassNames = 'font-light text-h4 mb-1 h-9';
const inactiveClassNames =
    'after:scale-x-0 after:transition-all after:duration-150 after:ease-in-out hover:after:scale-x-100 focus:after:scale-x-100 active:after:scale-x-100';
const activeClassNames = 'after:scale-x-100 after:border-primary';
const iconClassNames = 'hover:animate-pop focus:animate-pop';
const bigIconClassNames = 'w-8 h-8';
const smallIconClassNames = 'w-6 h-6';
const withoutAnimationClassNames = 'after:border-b-0';

@Directive({
    selector: 'a[puiHeaderMainMenuItem], button[puiHeaderMainMenuItem]',
    host: {
        class: classNames,
        '[class]': 'stateClassNames()',
    },
})
export class PuiHeaderMainMenuItemDirective implements OnInit, OnDestroy {
    private _elementRef = inject(ElementRef);
    private _renderer = inject(Renderer2);
    private _translate = inject(TranslateService);

    readonly routerLink = input<string | null>();

    readonly routerLinkActiveOptions = input<Partial<IsActiveMatchOptions>>();

    /** Overrides the active state, which is otherwise derived from `routerLink` */
    readonly isActive = input<boolean | null>();

    readonly withAnimation = input(true);

    readonly isSmall = input(false);

    readonly isIcon = input(false);

    /** Whether the item is active, either set by `isActive` or derived from `routerLink` */
    readonly active = menuItemActive({
        routerLink: this.routerLink,
        routerLinkActiveOptions: this.routerLinkActiveOptions,
        isActive: this.isActive,
    });

    protected readonly stateClassNames = computed(() => {
        const active = this.active();
        const isIcon = this.isIcon();
        const isSmall = this.isSmall();
        return [
            !isIcon && isSmall ? smallClassNames : '',
            !isIcon && !isSmall ? bigClassNames : '',
            active ? activeClassNames : inactiveClassNames,
            isIcon ? iconClassNames : '',
            isIcon && isSmall ? smallIconClassNames : '',
            isIcon && !isSmall ? bigIconClassNames : '',
            this.withAnimation() ? '' : withoutAnimationClassNames,
        ]
            .filter(Boolean)
            .join(' ');
    });

    private readonly _screenReaderTextElement = signal<HTMLSpanElement | null>(null);

    constructor() {
        effect(() => {
            const screenReaderTextElement = this._screenReaderTextElement();
            if (screenReaderTextElement) {
                setScreenReaderText(this.active(), screenReaderTextElement, this._translate);
            }
        });
    }

    ngOnInit(): void {
        this._screenReaderTextElement.set(createScreenReaderTextElement(this._elementRef, this._renderer));
        const liClassNames = ['inline-block'].concat(this.isIcon() ? (this.isSmall() ? ['h-6'] : ['h-8']) : []);
        wrapHostWithListItemElement(this._elementRef, this._renderer, ...liClassNames);
    }

    ngOnDestroy(): void {
        removeParentElementFromDom(this._elementRef, this._renderer);
    }
}

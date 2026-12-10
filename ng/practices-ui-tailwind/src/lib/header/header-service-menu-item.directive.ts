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

const className =
    'text-sm leading-normal font-sans font-normal inline-block no-underline h-4 my-0 outline-hidden after:block after:content hover:text-surface-foreground';
const activeClassNames = 'after:border-primary after:scale-x-100';
const inactiveClassNames =
    'after:border-border-strong after:scale-x-0 after:transition-transform after:duration-100 after:ease-in-out hover:after:scale-x-100 focus:after:scale-x-100 active:after:scale-x-100';
const withoutAnimationClassNames = 'after:border-b-0';
const withAnimationClassNames = 'after:border-b-2';

@Directive({
    selector: '[puiHeaderServiceMenuItem]',
    host: {
        class: className,
        '[class]': 'stateClassNames()',
    },
})
export class PuiHeaderServiceMenuItemDirective implements OnInit, OnDestroy {
    private _elementRef = inject(ElementRef);
    private _renderer = inject(Renderer2);
    private _translate = inject(TranslateService);

    readonly routerLink = input<string | null>();

    readonly routerLinkActiveOptions = input<Partial<IsActiveMatchOptions>>();

    /** Overrides the active state, which is otherwise derived from `routerLink` */
    readonly isActive = input<boolean | null>();

    readonly withAnimation = input(true);

    /** Whether the item is active, either set by `isActive` or derived from `routerLink` */
    readonly active = menuItemActive({
        routerLink: this.routerLink,
        routerLinkActiveOptions: this.routerLinkActiveOptions,
        isActive: this.isActive,
    });

    protected readonly stateClassNames = computed(() => {
        if (!this.withAnimation()) {
            return withoutAnimationClassNames;
        }
        return `${withAnimationClassNames} ${this.active() ? activeClassNames : inactiveClassNames}`;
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
        wrapHostWithListItemElement(this._elementRef, this._renderer, 'inline-block');
        this._screenReaderTextElement.set(createScreenReaderTextElement(this._elementRef, this._renderer));
    }

    ngOnDestroy(): void {
        removeParentElementFromDom(this._elementRef, this._renderer);
    }
}

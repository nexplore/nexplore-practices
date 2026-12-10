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
} from '../util/menu-item-utils';

const className =
    'font-sans font-normal text-sm leading-normal no-underline inline-block h-5 outline-hidden mr-9 last-of-type:mr-0 last:mb-0';
const linkClassNames =
    'after:block after:border-b-2 w-fit after:scale-x-0 after:transition-transform after:duration-100 after:ease-in-out hover:after:scale-x-100 focus:after:scale-x-100 active:after:scale-x-100 hover:text-surface-foreground';
const activeClassNames = 'after:border-primary after:scale-x-100';
const inactiveClassNames =
    'after:border-border-strong after:scale-x-0 after:transition-transform after:duration-100 after:ease-in-out hover:after:scale-x-100 focus:after:scale-x-100 active:after:scale-x-100';
const withoutAnimationClassNames = 'after:border-b-0';

@Directive({
    selector: '[puiFooterMenuItem]',
    host: {
        class: className,
        role: 'listitem',
        '[class]': 'stateClassNames()',
    },
})
export class PuiFooterMenuItemDirective implements OnInit, OnDestroy {
    private _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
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

    private readonly _isAnchor = this._elementRef.nativeElement.matches('a');

    private readonly _isLink = computed(() => !!this.routerLink() || this._isAnchor);

    protected readonly stateClassNames = computed(() => {
        const active = this.active();
        const withAnimation = this.withAnimation();
        const isLink = this._isLink();
        return [
            isLink ? linkClassNames : '',
            withAnimation ? '' : withoutAnimationClassNames,
            isLink && withAnimation && !active ? inactiveClassNames : '',
            withAnimation && active ? activeClassNames : '',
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
    }

    ngOnDestroy(): void {
        removeParentElementFromDom(this._elementRef, this._renderer);
    }
}

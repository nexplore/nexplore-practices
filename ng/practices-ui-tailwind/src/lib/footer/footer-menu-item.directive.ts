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

@Directive({
    selector: '[puiFooterMenuItem]',
    host: {
        class: 'pui-footer-menu-item',
        role: 'listitem',
        '[attr.data-link]': "_isLink() ? 'true' : null",
        '[attr.data-state]': "active() ? 'active' : 'inactive'",
        '[attr.data-animated]': "withAnimation() ? 'true' : 'false'",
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

    protected readonly _isLink = computed(() => !!this.routerLink() || this._isAnchor);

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

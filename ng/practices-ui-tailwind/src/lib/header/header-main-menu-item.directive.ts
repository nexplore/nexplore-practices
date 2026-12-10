import { Directive, ElementRef, OnDestroy, OnInit, Renderer2, effect, inject, input, signal } from '@angular/core';
import { IsActiveMatchOptions } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';

import { menuItemActive } from '../menu-item.service';
import {
    createScreenReaderTextElement,
    removeParentElementFromDom,
    setScreenReaderText,
    wrapHostWithListItemElement,
} from '../util/menu-item-utils';

@Directive({
    selector: 'a[puiHeaderMainMenuItem], button[puiHeaderMainMenuItem]',
    host: {
        class: 'pui-header-main-menu-item',
        '[attr.data-state]': "active() ? 'active' : 'inactive'",
        '[attr.data-size]': "isSmall() ? 'small' : 'default'",
        '[attr.data-icon]': "isIcon() ? 'true' : null",
        '[attr.data-animated]': "withAnimation() ? 'true' : 'false'",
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

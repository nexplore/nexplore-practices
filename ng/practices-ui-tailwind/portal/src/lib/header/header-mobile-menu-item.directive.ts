import { Directive, ElementRef, OnDestroy, OnInit, Renderer2, inject } from '@angular/core';
import { removeParentElementFromDom, wrapHostWithListItemElement } from '../util/menu-item-utils';

@Directive({
    selector: 'a[puiHeaderMobileMenuItem], button[puiHeaderMobileMenuItem]',
    host: { class: 'pui-header-mobile-menu-item' },
})
export class PuiHeaderMobileMenuItemDirective implements OnInit, OnDestroy {
    private _renderer = inject(Renderer2);
    private _elementRef = inject(ElementRef);

    ngOnInit(): void {
        wrapHostWithListItemElement(this._elementRef, this._renderer, 'inline-block', 'mr-6', 'last-of-type:mr-0');
    }

    ngOnDestroy(): void {
        removeParentElementFromDom(this._elementRef, this._renderer);
    }
}

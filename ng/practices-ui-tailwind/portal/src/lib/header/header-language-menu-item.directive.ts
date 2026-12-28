import {
    Directive,
    ElementRef,
    Renderer2,
    afterNextRender,
    computed,
    effect,
    inject,
    input,
    output,
} from '@angular/core';
import { injectLabel } from '@nexplore/practices-ui-tailwind';

import { applyLanguageAriaAttributes } from '../util/aria.utils';

/**
 * A language switch button. The content is rendered as it is, `language` is emitted by `languageChanged` on click.
 *
 * @example
 * ```html
 * <button type="button" puiHeaderLanguageMenuItem language="de" [isActive]="lang === 'de'" (languageChanged)="use($event)">de</button>
 * ```
 */
@Directive({
    selector: 'button[puiHeaderLanguageMenuItem]',
    host: {
        class: 'pui-header-language-menu-item',
        '[attr.data-state]': "isActive() ? 'active' : 'inactive'",
        '[tabIndex]': 'isActive() ? -1 : 0',
        '[attr.aria-description]': 'ariaDescription()',
        '(click)': 'onClick()',
    },
})
export class PuiHeaderLanguageMenuItemDirective {
    private _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private _renderer = inject(Renderer2);
    private readonly _label = injectLabel();

    protected readonly ariaDescription = computed(() => this._label('Practices.Labels_Navigation_ChooseOtherLanguage'));

    /** The language code of this item, e.g. `de` */
    readonly language = input.required<string>();

    readonly isActive = input(false);

    /** Emits `language` when an inactive item is clicked */
    readonly languageChanged = output<string>();

    constructor() {
        effect(() => applyLanguageAriaAttributes(this._elementRef, this.language()));

        // The siblings are rendered by now
        afterNextRender(() => this._renderSeparator());
    }

    protected onClick() {
        if (!this.isActive()) {
            this.languageChanged.emit(this.language());
        }
    }

    /** Separates this item from the next one */
    private _renderSeparator() {
        if (this._elementRef.nativeElement.nextElementSibling) {
            const span: HTMLSpanElement = this._renderer.createElement('span');
            span.textContent = '|';

            this._renderer.insertBefore(
                this._elementRef.nativeElement.parentElement,
                span,
                this._elementRef.nativeElement.nextElementSibling
            );
        }
    }
}

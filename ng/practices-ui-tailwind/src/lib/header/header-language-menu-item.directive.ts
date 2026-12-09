import { Directive, ElementRef, Renderer2, afterNextRender, effect, inject, input, output } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

import { applyLanguageAriaAttributes } from '../util/aria.utils';

const className =
    'font-normal text-small uppercase inline-block h-5 leading-tight mx-1.5 no-underline outline-hidden last-of-type:mr-0 first-of-type:ml-0';
const activeClassNames = 'border-b-2 border-brand';
const inactiveClassNames =
    'border-b-0 after:block after:border-b-2 after:scale-x-0 after:transition-transform after:duration-100 after:ease-in-out hover:after:scale-x-100 focus:after:scale-x-100 active:after:scale-x-100';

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
        class: className,
        '[class]': 'isActive() ? activeClassNames : inactiveClassNames',
        '[tabIndex]': 'isActive() ? -1 : 0',
        '[attr.aria-description]': 'ariaDescription',
        '(click)': 'onClick()',
    },
})
export class PuiHeaderLanguageMenuItemDirective {
    private _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private _renderer = inject(Renderer2);
    private _translateService = inject(TranslateService);

    protected readonly activeClassNames = activeClassNames;
    protected readonly inactiveClassNames = inactiveClassNames;
    protected readonly ariaDescription = this._translateService.instant(
        'Practices.Labels_Navigation_ChooseOtherLanguage',
    ) as string;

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
                this._elementRef.nativeElement.nextElementSibling,
            );
        }
    }
}

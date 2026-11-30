import {
    AfterViewInit,
    Directive,
    ElementRef,
    HostBinding,
    HostListener,
    OnInit,
    Renderer2,
    effect,
    inject,
    input,
    linkedSignal,
    output,
    untracked,
} from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

import { applyLanguageAriaAttributes } from '../util/aria.utils';
import { PuiLocale } from '../util/constants';
import { setHostAttr, setHostClassNames } from '../util/utils';

const className =
    'font-normal text-small uppercase inline-block h-5 leading-tight mx-1.5 no-underline outline-hidden last-of-type:mr-0 first-of-type:ml-0';
const activeClassNames = 'border-b-2 border-brand';
const inactiveClassNames =
    'border-b-0 after:block after:border-b-2 after:scale-x-0 after:transition-transform after:duration-100 after:ease-in-out hover:after:scale-x-100 focus:after:scale-x-100 active:after:scale-x-100';

@Directive({
    standalone: true,
    selector: 'button[puiHeaderLanguageMenuItem]',
})
export class PuiHeaderLanguageMenuItemDirective implements OnInit, AfterViewInit {
    private _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
    private _renderer = inject(Renderer2);
    private _translateService = inject(TranslateService);

    @HostListener('click')
    onClick() {
        if (!this.isActive()) {
            this.languageChanged.emit(this._language());
        }

        this.updateStylesAndAriaAttributes();
    }

    @HostBinding('class')
    className: string = className;

    readonly isActive = input(false);

    readonly languageChanged = output<string>();

    /** The language of this item. If set, it is also rendered as the text content of the element. */
    readonly language = input<PuiLocale | null>();

    /** The effective language, falls back to `en` or to the text content of the element */
    private readonly _language = linkedSignal<PuiLocale>(() => {
        const language = this.language();
        return (language === undefined ? 'en' : language) as PuiLocale;
    });

    constructor() {
        effect(() => {
            const isActive = this.isActive();
            this._elementRef.nativeElement.tabIndex = isActive ? -1 : 0;
            untracked(() => this.updateStylesAndAriaAttributes());
        });

        effect(() => {
            const language = this.language();
            if (language !== undefined) {
                this._elementRef.nativeElement.innerText = language ?? '';
            }
        });
    }

    ngOnInit(): void {
        this.renderSeparator();

        setHostAttr(
            'aria-description',
            this._translateService.instant('Practices.Labels_Navigation_ChooseOtherLanguage'),
            this._elementRef,
        );
    }

    ngAfterViewInit(): void {
        if (!this._language()) {
            this._language.set(this._elementRef.nativeElement.innerText?.trim() as PuiLocale);
        }

        this.updateStylesAndAriaAttributes();
    }

    private updateStylesAndAriaAttributes(): void {
        setHostClassNames(
            {
                [activeClassNames]: this.isActive(),
                [inactiveClassNames]: !this.isActive(),
            },
            this._elementRef,
        );

        applyLanguageAriaAttributes(this._elementRef, this._language());
    }

    private renderSeparator(): void {
        if (this._elementRef.nativeElement.nextElementSibling) {
            const span: HTMLSpanElement = this._renderer.createElement('span');
            span.innerText = '|';

            this._renderer.insertBefore(
                this._elementRef.nativeElement.parentElement,
                span,
                this._elementRef.nativeElement.nextElementSibling,
            );
        }
    }
}

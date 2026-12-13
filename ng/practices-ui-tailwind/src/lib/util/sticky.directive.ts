import { DestroyRef, Directive, effect, ElementRef, inject, input, untracked } from '@angular/core';
import { getScrollParent, setClassNames } from './utils';

@Directive({
    selector: '[puiSticky], [puiStickyClass]',
})
export class PuiStickyDirective {
    private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

    private readonly resizeObserver = new ResizeObserver(() => this.toggleClass());

    private scrollParent: Element | Document | null = null;

    readonly puiSticky = input<boolean | undefined>(undefined);

    readonly puiStickyClass = input('');

    readonly puiStickyThresholdPx = input(0);

    readonly puiStickyDir = input<'top' | 'left' | 'right' | 'bottom'>('top');

    readonly puiStickyOffClass = input('');

    toggleClass: () => void = () => {
        const el = this.elementRef.nativeElement;
        const rect = el.getBoundingClientRect();

        const parentRect =
            this.scrollParent === document
                ? { [this.puiStickyDir()]: 0 }
                : ((this.scrollParent as Element | null)?.getBoundingClientRect?.() ?? { [this.puiStickyDir()]: 0 });

        const isSticky =
            rect.height > 0 &&
            rect[this.puiStickyDir()] - parentRect[this.puiStickyDir()] <= this.puiStickyThresholdPx();
        setClassNames(
            { [this.puiStickyClass()]: isSticky, [this.puiStickyOffClass()]: !isSticky },
            this.elementRef.nativeElement,
        );
    };

    constructor() {
        effect(() => {
            // Track all inputs, so the sticky state gets updated whenever one of them changes
            this.puiSticky();
            this.puiStickyClass();
            this.puiStickyThresholdPx();
            this.puiStickyDir();
            this.puiStickyOffClass();
            untracked(() => this.updateSticky());
        });

        inject(DestroyRef).onDestroy(() => {
            this.resizeObserver.disconnect();
            this.scrollParent?.removeEventListener('scroll', this.toggleClass);
        });
    }

    private updateSticky() {
        const puiSticky = this.puiSticky();
        if (puiSticky || (this.puiStickyClass() && puiSticky === undefined)) {
            this.elementRef.nativeElement.style.position = 'sticky';
            this.elementRef.nativeElement.style[this.puiStickyDir()] = `${this.puiStickyThresholdPx()}px`;

            this.resizeObserver.observe(this.elementRef.nativeElement);

            this.scrollParent = getScrollParent(this.elementRef.nativeElement);

            this.scrollParent?.addEventListener('scroll', this.toggleClass);
        } else {
            this.elementRef.nativeElement.style.removeProperty('position');
            const puiStickyDir = this.puiStickyDir();
            if (puiStickyDir) {
                this.elementRef.nativeElement.style.removeProperty(puiStickyDir);
            }

            this.resizeObserver.disconnect();

            this.scrollParent?.removeEventListener('scroll', this.toggleClass);
        }
    }
}

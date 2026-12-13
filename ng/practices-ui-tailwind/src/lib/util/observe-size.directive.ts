import { afterNextRender, DestroyRef, Directive, ElementRef, inject, output, signal } from '@angular/core';

export type SizeChange = DOMRect;

@Directive({
    selector: '[puiObserveSize]',
})
export class PuiObserveSizeDirective {
    private readonly _width = signal(0);
    readonly width = this._width.asReadonly();
    readonly puiObserveSize = output<SizeChange>();

    constructor() {
        const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
        const destroy = inject(DestroyRef);
        afterNextRender(() => {
            if (typeof ResizeObserver === 'undefined') return;
            const observer = new ResizeObserver(([entry]) => {
                this._width.set(entry.contentRect.width);
                this.puiObserveSize.emit(entry.contentRect);
            });
            observer.observe(host);
            destroy.onDestroy(() => observer.disconnect());
        });
    }
}

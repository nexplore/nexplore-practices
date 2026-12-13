import { afterNextRender, computed, DestroyRef, Directive, ElementRef, inject, output, signal } from '@angular/core';

export type SizeChange = DOMRect;

@Directive({
    selector: '[puiObserveSize]',
})
export class PuiObserveSizeDirective {
    private readonly _size = signal<SizeChange | null>(null);
    readonly size = this._size.asReadonly();
    readonly width = computed(() => this.size()?.width ?? 0);
    readonly puiObserveSize = output<SizeChange>();

    constructor() {
        const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
        const destroy = inject(DestroyRef);
        afterNextRender(() => {
            if (typeof ResizeObserver === 'undefined') return;
            const observer = new ResizeObserver(([entry]) => {
                this._size.set(entry.contentRect);
                this.puiObserveSize.emit(entry.contentRect);
            });
            observer.observe(host);
            destroy.onDestroy(() => observer.disconnect());
        });
    }
}

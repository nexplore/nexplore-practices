import { Directive, ElementRef, OnDestroy, OnInit, inject, output } from '@angular/core';

export type SizeChange = DOMRect;

@Directive({
    standalone: true,
    selector: '[puiObserveSize]',
})
export class PuiObserveSizeDirective implements OnInit, OnDestroy {
    private elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

    private obs?: ResizeObserver;

    readonly puiObserveSize = output<SizeChange>();

    ngOnInit(): void {
        const obs = new ResizeObserver((ch) => {
            this.puiObserveSize.emit(ch[0].contentRect);
        });
        this.obs = obs;
        obs.observe(this.elementRef.nativeElement);

        this.puiObserveSize.emit(this.elementRef.nativeElement.getBoundingClientRect());
    }

    ngOnDestroy(): void {
        this.obs?.disconnect();
    }
}

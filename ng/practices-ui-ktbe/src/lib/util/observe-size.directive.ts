import { Directive, ElementRef, EventEmitter, OnDestroy, OnInit, Output } from '@angular/core';

export type SizeChange = DOMRect;

@Directive({
    standalone: true,
    selector: '[puibeObserveSize]',
})
export class PuibeObserveSizeDirective implements OnInit, OnDestroy {
    private obs: ResizeObserver;

    @Output()
    public puibeObserveSize = new EventEmitter<SizeChange>();

    constructor(private elementRef: ElementRef<HTMLElement>) {}

    public ngOnInit(): void {
        this.obs = new ResizeObserver((ch) => {
            this.puibeObserveSize.emit(ch[0].contentRect);
        });
        this.obs.observe(this.elementRef.nativeElement);

        this.puibeObserveSize.emit(this.elementRef.nativeElement.getBoundingClientRect());
    }

    public ngOnDestroy(): void {
        this.obs.disconnect();
    }
}

import { Directive, ElementRef, effect, inject, input, OnDestroy, OnInit, output, untracked } from '@angular/core';

export type ScreenPositionChange = { left: number; top: number; height: number; width: number };

@Directive({
    standalone: true,
    selector: '[puiObserveScreenPosition]',
})
export class ObserveScreenPositionDirective implements OnInit, OnDestroy {
    private elementRef = inject(ElementRef<HTMLElement>);
    private isActive = true;
    private prevVal: ScreenPositionChange | null = null;

    /** Observes the position on the screen. Checks continously every frame */
    readonly puiObserveScreenPosition = output<ScreenPositionChange>();

    /** Enables or disables the observation. Default: `true` */
    readonly puiObserveScreenPositionEnabled = input(true);

    constructor() {
        effect(() => {
            const enabled = this.puiObserveScreenPositionEnabled();
            untracked(() => this._setEnabled(enabled));
        });
    }

    private _setEnabled(val: boolean) {
        if (val && !this.isActive) {
            this.isActive = true;
            requestAnimationFrame(this.observe);
            this.prevVal = null;
        } else {
            this.isActive = val;
            this.prevVal = null;
        }
    }

    private observe = (): void => {
        const rect = this.elementRef.nativeElement.getBoundingClientRect();
        const change = {
            left: Math.min(rect.left, window.outerWidth),
            top: Math.min(rect.top, window.outerHeight),
            width: rect.width,
            height: rect.height,
        };

        const isSame =
            this.prevVal &&
            this.prevVal.top === change.top &&
            this.prevVal.left === change.left &&
            this.prevVal.width === change.width &&
            this.prevVal.height === change.height;

        if (!isSame) {
            this.puiObserveScreenPosition.emit(change);
        }

        this.prevVal = change;
        if (this.isActive) {
            requestAnimationFrame(this.observe);
        }
    };

    ngOnInit(): void {
        requestAnimationFrame(this.observe);
    }

    ngOnDestroy(): void {
        this.isActive = false;
    }
}

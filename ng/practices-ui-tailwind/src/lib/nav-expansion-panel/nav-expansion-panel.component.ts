import { CommonModule, NgClass } from '@angular/common';
import {
    AfterViewInit,
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    ElementRef,
    HostBinding,
    HostListener,
    Renderer2,
    inject,
    input,
    output,
    viewChild,
    viewChildren,
} from '@angular/core';
import { outputFromObservable } from '@angular/core/rxjs-interop';
import { Subject } from 'rxjs';
import { PuiExpansionPanelComponent } from '../expansion-panel/expansion-panel.component';

@Component({
    standalone: true,
    selector: 'pui-nav-expansion-panel',
    templateUrl: './nav-expansion-panel.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiExpansionPanelComponent, CommonModule, NgClass],
})
export class PuiNavExpansionPanelComponent implements AfterViewInit {
    private readonly renderer = inject(Renderer2);
    private readonly cdr = inject(ChangeDetectorRef);

    @HostListener('window:resize', []) onWindowResize() {
        this.updateBar();
    }

    @HostBinding('class') className = 'block';

    readonly expansionPanel = viewChild.required(PuiExpansionPanelComponent);

    readonly movingBar = viewChild.required<ElementRef<HTMLDivElement>>('movingBar');

    readonly navHeadings = viewChildren<ElementRef<HTMLAnchorElement>>('navHeading');

    readonly navigationHeadings = input<string[]>();

    readonly heading = input<string>();

    private readonly _headingClicked$ = new Subject<number>();

    /** Emits the index of a clicked heading. If nobody listens to this output, the clicked heading gets activated automatically. */
    readonly headingClicked = outputFromObservable(this._headingClicked$);

    readonly activeIndexChanged = output<number>();

    private _activeIndex = -1;
    get activeIndex() {
        return this._activeIndex;
    }
    private set activeIndex(value: number) {
        this._activeIndex = value;
        this.cdr.detectChanges();
        this.updateBar();
        this.activeIndexChanged.emit(value);
    }

    ngAfterViewInit() {
        this.clearActive(); // Reset initially, so the bar has it's height and top set.
    }

    setActive(index: number) {
        if (index === this.activeIndex) {
            return;
        }

        this.activeIndex = index;
    }

    onHeadingClick(index: number, event: MouseEvent) {
        event.preventDefault();

        if (!this._headingClicked$.observed) {
            this.setActive(index);
        }

        this._headingClicked$.next(index);
    }

    clearActive() {
        this.activeIndex = -1;
    }

    private updateBar() {
        let targetHeight = 0;
        let targetTop = 0;

        if (this.activeIndex > -1) {
            const headings = this.navHeadings();

            const targetHeading = headings[this.activeIndex];
            targetHeight = targetHeading?.nativeElement?.offsetHeight || 0;
            targetTop = targetHeading?.nativeElement?.offsetTop || 0;
        }

        const movingBar = this.movingBar().nativeElement;
        this.renderer.setStyle(movingBar, 'height', `${targetHeight}px`);
        this.renderer.setStyle(movingBar, 'top', `${targetTop}px`);
    }
}

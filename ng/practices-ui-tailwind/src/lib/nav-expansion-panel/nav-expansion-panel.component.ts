import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    afterRenderEffect,
    input,
    output,
    signal,
    viewChild,
    viewChildren,
} from '@angular/core';
import { PuiExpansionPanelComponent } from '../expansion-panel/expansion-panel.component';

@Component({
    selector: 'pui-nav-expansion-panel',
    templateUrl: './nav-expansion-panel.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiExpansionPanelComponent],
    host: {
        class: 'pui-nav-expansion-panel',
        '(window:resize)': 'updateBar()',
    },
})
export class PuiNavExpansionPanelComponent {
    readonly expansionPanel = viewChild.required(PuiExpansionPanelComponent);

    private readonly _movingBar = viewChild.required<ElementRef<HTMLDivElement>>('movingBar');

    private readonly _navHeadings = viewChildren<ElementRef<HTMLAnchorElement>>('navHeading');

    readonly navigationHeadings = input<string[]>();

    readonly heading = input<string>();

    /** Emits the index of a clicked heading. The clicked heading is activated as well. */
    readonly headingClicked = output<number>();

    /** Emits the new index whenever the active heading changes */
    readonly activeIndexChanged = output<number>();

    private readonly _activeIndex = signal(-1);

    /** Index of the active heading, `-1` if none is active */
    readonly activeIndex = this._activeIndex.asReadonly();

    constructor() {
        // Moves the bar to the active heading, once the headings are rendered
        afterRenderEffect({
            write: () => {
                this._activeIndex();
                this._navHeadings();
                this.updateBar();
            },
        });
    }

    setActive(index: number) {
        if (index === this._activeIndex()) {
            return;
        }

        this._activeIndex.set(index);
        this.activeIndexChanged.emit(index);
    }

    clearActive() {
        this.setActive(-1);
    }

    protected onHeadingClick(index: number, event: MouseEvent) {
        event.preventDefault();
        this.setActive(index);
        this.headingClicked.emit(index);
    }

    protected updateBar() {
        const activeIndex = this._activeIndex();
        const targetHeading = activeIndex > -1 ? this._navHeadings()[activeIndex]?.nativeElement : undefined;

        const movingBar = this._movingBar().nativeElement;
        movingBar.style.height = `${targetHeading?.offsetHeight ?? 0}px`;
        movingBar.style.top = `${targetHeading?.offsetTop ?? 0}px`;
    }
}

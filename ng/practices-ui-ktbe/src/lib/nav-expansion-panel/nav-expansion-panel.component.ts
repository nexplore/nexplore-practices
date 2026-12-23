import { NgClass } from '@angular/common';
import {
    AfterViewInit,
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    ElementRef,
    EventEmitter,
    HostBinding,
    HostListener,
    Input,
    Output,
    QueryList,
    Renderer2,
    ViewChild,
    ViewChildren,
} from '@angular/core';
import { PuibeExpansionPanelComponent } from '../expansion-panel/expansion-panel.component';

@Component({
    standalone: true,
    selector: 'puibe-nav-expansion-panel',
    templateUrl: './nav-expansion-panel.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuibeExpansionPanelComponent, NgClass],
})
export class PuibeNavExpansionPanelComponent implements AfterViewInit {
    @HostListener('window:resize', []) public onWindowResize() {
        this.updateBar();
    }

    @HostBinding('class') public className = 'block';

    @ViewChild(PuibeExpansionPanelComponent, { static: true }) public expansionPanel: PuibeExpansionPanelComponent;

    @ViewChild('movingBar') public movingBar: ElementRef<HTMLDivElement>;

    @ViewChildren('navHeading') public navHeadings: QueryList<ElementRef<HTMLAnchorElement>>;

    @Input() public navigationHeadings: string[];

    @Input() public heading: string;

    @Output() public headingClicked: EventEmitter<number> = new EventEmitter<number>();

    @Output() public activeIndexChanged: EventEmitter<number> = new EventEmitter<number>();

    private _activeIndex: number;
    public get activeIndex() {
        return this._activeIndex;
    }
    private set activeIndex(value: number) {
        this._activeIndex = value;
        this.cdr.detectChanges();
        this.updateBar();
        this.activeIndexChanged.emit(value);
    }

    constructor(
        private readonly renderer: Renderer2,
        private readonly cdr: ChangeDetectorRef
    ) {}

    public ngAfterViewInit() {
        this.clearActive(); // Reset initially, so the bar has it's height and top set.
    }

    public setActive(index: number) {
        if (index === this.activeIndex) {
            return;
        }

        this.activeIndex = index;
    }

    public onHeadingClick(index: number, event: MouseEvent) {
        event.preventDefault();

        if (!this.headingClicked.observed) {
            this.setActive(index);
        }

        this.headingClicked.emit(index);
    }

    public clearActive() {
        this.activeIndex = -1;
    }

    private updateBar() {
        let targetHeight = 0;
        let targetTop = 0;

        if (this.activeIndex > -1) {
            const headings = this.navHeadings.toArray();

            const targetHeading = headings[this.activeIndex];
            targetHeight = targetHeading?.nativeElement?.offsetHeight || 0;
            targetTop = targetHeading?.nativeElement?.offsetTop || 0;
        }

        this.renderer.setStyle(this.movingBar.nativeElement, 'height', `${targetHeight}px`);
        this.renderer.setStyle(this.movingBar.nativeElement, 'top', `${targetTop}px`);
    }
}

import { animate, AnimationTriggerMetadata, state, style, transition, trigger } from '@angular/animations';
import { CdkAccordionItem, CdkAccordionModule } from '@angular/cdk/accordion';
import { CommonModule } from '@angular/common';
import {
    AfterViewInit,
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    ElementRef,
    HostBinding,
    Input,
    OnChanges,
    OnDestroy,
    OnInit,
    ViewChild,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { PuibeIconArrowComponent } from '../icons/icon-arrow.component';
import { isElementVisibleInVerticalScrollView } from '../util/utils';

let nextUniqueId = 0;

const ANIMATION_DURATION_MS = 225;

type HeadingAfterLayout = {
    heading: HTMLElement;
    headingAfterWrapper: HTMLElement;
    headingAfterInlineHost: HTMLElement;
    headingAfterActionHost: HTMLElement;
};

const bodyExpansionAnimation: AnimationTriggerMetadata = trigger('bodyExpansion', [
    state(
        'collapsed',
        style({
            height: '0px',
            visibility: 'hidden',
            paddingTop: '0px',
            paddingBottom: '0px',
            overflow: 'hidden',
            display: 'none',
        })
    ),
    state('expanded', style({ height: '*', visibility: 'visible' })),
    transition('expanded <=> collapsed', [
        animate(`0ms`, style({ overflow: 'hidden' })),
        animate(`${ANIMATION_DURATION_MS}ms cubic-bezier(0.4,0.0,0.2,1)`),
        animate(`0ms`, style({ overflow: 'hidden' })),
    ]),
]);

@Component({
    standalone: true,
    selector: 'puibe-expansion-panel',
    templateUrl: './expansion-panel.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CdkAccordionModule, PuibeIconArrowComponent, CommonModule, TranslatePipe],
    animations: [bodyExpansionAnimation],
})
export class PuibeExpansionPanelComponent implements OnInit, AfterViewInit, OnChanges, OnDestroy {
    @HostBinding('class')
    public className = 'block';

    @ViewChild(CdkAccordionItem, { static: true })
    public accordionItem: CdkAccordionItem;

    @ViewChild('content', { static: true })
    public contentRef: ElementRef<HTMLElement>;

    @ViewChild('headingText')
    public headingText?: ElementRef<HTMLElement>;

    @ViewChild('headingAfterWrapper')
    public headingAfterWrapper?: ElementRef<HTMLElement>;

    @ViewChild('headingAfterInlineHost')
    public headingAfterInlineHost?: ElementRef<HTMLElement>;

    @ViewChild('headingAfterActionHost')
    public headingAfterActionHost?: ElementRef<HTMLElement>;

    private _id: string = (nextUniqueId++).toString();
    @Input()
    public set id(value: string) {
        this._id = value;
    }
    public get id() {
        return this._id;
    }

    @Input() public heading: string;

    @Input() public headingLevel = '2';

    @Input() public caption: string;

    @Input()
    public set isExpanded(value: boolean) {
        if (this.isInitiallyCollapsed !== undefined) {
            this.isInitiallyCollapsed = false;
        }
        this.accordionItem.expanded = value;
    }
    public get isExpanded(): boolean {
        return this.accordionItem.expanded;
    }

    @Input()
    public variant: 'sand' | 'white' | 'red' | 'light-sand' = 'sand';

    @Input()
    public addItemPadding = true;

    @Input()
    public compact = false;

    /**
     * By default, when expanding a panel, it will automaticly scroll into view. Also, when toggling a already expanded panel which is only barely visible on the screen, it will scroll into view INSTEAD of collapsing.
     * Set to `true` to disable this behavior.
     */
    @Input()
    public disableScrollIntoView = false;

    /**
     * If `true`, allows scrolling the panel content, when overflowing
     */
    @Input()
    public enableContentScroll = false;

    /**
     * If `true`, truncates the heading text with ellipsis when it overflows.
     */
    @Input()
    public truncateHeading = false;

    public get isSand(): boolean {
        return this.variant === 'sand';
    }

    public get isLightSand(): boolean {
        return this.variant === 'light-sand';
    }

    public get isWhite(): boolean {
        return this.variant === 'white';
    }

    public get isRed(): boolean {
        return this.variant === 'red';
    }

    // The idea of this property:
    // `isInitiallyCollapsed` is only true, if `isExpanded` is initially false. As soon `isExpanded` gets changed, `isInitiallyCollapsed` gets reset to false.
    public isInitiallyCollapsed?: boolean = undefined;

    private resizeObserver?: ResizeObserver;

    constructor(
        private elRef: ElementRef<HTMLElement>,
        private cdr: ChangeDetectorRef
    ) {}

    public ngOnInit(): void {
        this.isInitiallyCollapsed = !this.isExpanded;
    }

    public ngAfterViewInit(): void {
        this.resizeObserver = new ResizeObserver(() => this.updateHeadingAfterPosition());

        queueMicrotask(() => {
            if (this.headingText?.nativeElement) {
                this.resizeObserver?.observe(this.headingText.nativeElement);
            }

            this.resizeObserver?.observe(this.elRef.nativeElement);
            this.updateHeadingAfterPosition();
        });
    }

    public ngOnChanges(): void {
        queueMicrotask(() => this.updateHeadingAfterPosition());
    }

    public ngOnDestroy(): void {
        this.resizeObserver?.disconnect();
    }

    public _getExpandedState(): 'expanded' | 'collapsed' {
        return this.accordionItem.expanded ? 'expanded' : 'collapsed';
    }

    public toggle(accordionItem: CdkAccordionItem) {
        if (
            !this.disableScrollIntoView &&
            accordionItem.expanded &&
            !isElementVisibleInVerticalScrollView(this.contentRef.nativeElement, 50)
        ) {
            // Content is obstructed, instead of collapsing, keep expandend and scroll to content. Another click is required to collapse
            this.scrollIntoView();
        } else {
            accordionItem.toggle();

            if (!this.disableScrollIntoView && accordionItem.expanded) {
                this.scrollIntoView(ANIMATION_DURATION_MS + 1);
            }
        }

        this.isInitiallyCollapsed = false;
    }

    public scrollIntoView(timeout = 1) {
        setTimeout(() => {
            this.elRef.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, timeout);
    }

    private updateHeadingAfterPosition(): void {
        const layout = this.getHeadingAfterLayout();

        if (!layout) {
            return;
        }

        const shouldRenderInActionArea = this.shouldRenderHeadingAfterInActionArea(layout.heading);
        const targetHost = shouldRenderInActionArea ? layout.headingAfterActionHost : layout.headingAfterInlineHost;

        this.updateInlineHostReservation(
            layout.headingAfterInlineHost,
            layout.headingAfterWrapper,
            shouldRenderInActionArea
        );
        this.moveHeadingAfterWrapper(layout.headingAfterWrapper, targetHost);
    }

    private getHeadingAfterLayout(): HeadingAfterLayout | undefined {
        const heading = this.headingText?.nativeElement;
        const headingAfterWrapper = this.headingAfterWrapper?.nativeElement;
        const headingAfterInlineHost = this.headingAfterInlineHost?.nativeElement;
        const headingAfterActionHost = this.headingAfterActionHost?.nativeElement;

        if (!heading || !headingAfterWrapper || !headingAfterInlineHost || !headingAfterActionHost) {
            return undefined;
        }

        return {
            heading,
            headingAfterWrapper,
            headingAfterInlineHost,
            headingAfterActionHost,
        };
    }

    private shouldRenderHeadingAfterInActionArea(heading: HTMLElement): boolean {
        if (this.truncateHeading) {
            return false;
        }

        // If heading wraps to more than one line (> 1.5× line height),
        // render the heading-after content in the action area (left to arrow-before).
        const computedLineHeight = parseFloat(getComputedStyle(heading).lineHeight);
        return heading.clientHeight > computedLineHeight * 1.5;
    }

    private updateInlineHostReservation(
        inlineHost: HTMLElement,
        headingAfterWrapper: HTMLElement,
        shouldReserveInlineSpace: boolean
    ): void {
        // Reserve inline space for the heading-after wrapper to prevent DOM oscillation:
        // When moving the wrapper to the action area, we keep the inline area width reserved
        // so the heading doesn't reflow and become single-line again, which would cause
        // the wrapper to move back inline on the next resize, creating a flicker loop.
        if (shouldReserveInlineSpace) {
            const wrapperWidth = Math.ceil(headingAfterWrapper.getBoundingClientRect().width);
            inlineHost.style.minWidth = `${wrapperWidth}px`;
        } else {
            inlineHost.style.minWidth = '';
        }
    }

    private moveHeadingAfterWrapper(headingAfterWrapper: HTMLElement, targetHost: HTMLElement): void {
        // Only move if the DOM parent actually changed to avoid unnecessary reflows.
        if (headingAfterWrapper.parentElement !== targetHost) {
            targetHost.appendChild(headingAfterWrapper);
            this.cdr.markForCheck();
        }
    }
}

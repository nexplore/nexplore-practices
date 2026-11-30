import { animate, AnimationTriggerMetadata, state, style, transition, trigger } from '@angular/animations';
import { CdkAccordionItem, CdkAccordionModule } from '@angular/cdk/accordion';
import { CommonModule } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    HostBinding,
    inject,
    input,
    model,
    OnChanges,
    OnInit,
    SimpleChanges,
    viewChild,
} from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { PuiIconArrowComponent } from '../icons/icon-arrow.component';
import { isElementVisibleInVerticalScrollView } from '../util/utils';

let nextUniqueId = 0;

const ANIMATION_DURATION_MS = 225;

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
        }),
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
    selector: 'pui-expansion-panel',
    templateUrl: './expansion-panel.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CdkAccordionModule, PuiIconArrowComponent, CommonModule, TranslateModule],
    animations: [bodyExpansionAnimation],
})
export class PuiExpansionPanelComponent implements OnInit, OnChanges {
    private elRef = inject<ElementRef<HTMLElement>>(ElementRef);

    @HostBinding('class')
    className = 'block';

    readonly accordionItem = viewChild.required(CdkAccordionItem);

    readonly contentRef = viewChild.required<ElementRef<HTMLElement>>('content');

    readonly id = input<string>((nextUniqueId++).toString());

    readonly heading = input('');

    readonly headingLevel = input<string | number>('2');

    readonly caption = input('');

    /** Whether the panel is expanded. Supports two-way binding `[(isExpanded)]`. */
    readonly isExpanded = model(false);

    readonly variant = input<'highlight' | 'white' | 'brand' | 'red' | 'very-light-secondary'>('highlight');

    readonly addItemPadding = input(true);

    readonly compact = input(false);

    /**
     * By default, when expanding a panel, it will automaticly scroll into view. Also, when toggling a already expanded panel which is only barely visible on the screen, it will scroll into view INSTEAD of collapsing.
     * Set to `true` to disable this behavior.
     */
    readonly disableScrollIntoView = input(false);

    /**
     * If `true`, allows scrolling the panel content, when overflowing
     */
    readonly enableContentScroll = input(false);

    get isHighlight(): boolean {
        return this.variant() === 'highlight';
    }

    get isLightHighlight(): boolean {
        return this.variant() === 'very-light-secondary';
    }

    get isWhite(): boolean {
        return this.variant() === 'white';
    }

    get isRed(): boolean {
        return this.variant() === 'red';
    }

    get isBrand(): boolean {
        return this.variant() === 'brand';
    }

    // The idea of this property:
    // `isInitiallyCollapsed` is only true, if `isExpanded` is initially false. As soon `isExpanded` gets changed, `isInitiallyCollapsed` gets reset to false.
    isInitiallyCollapsed?: boolean = undefined;

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['isExpanded'] && this.isInitiallyCollapsed !== undefined) {
            this.isInitiallyCollapsed = false;
        }
    }

    ngOnInit(): void {
        this.isInitiallyCollapsed = !this.isExpanded();
    }

    _getExpandedState(): 'expanded' | 'collapsed' {
        return this.isExpanded() ? 'expanded' : 'collapsed';
    }

    toggle(accordionItem: CdkAccordionItem) {
        const disableScrollIntoView = this.disableScrollIntoView();
        if (
            !disableScrollIntoView &&
            accordionItem.expanded &&
            !isElementVisibleInVerticalScrollView(this.contentRef().nativeElement, 50)
        ) {
            // Content is obstructed, instead of collapsing, keep expandend and scroll to content. Another click is required to collapse
            this.scrollIntoView();
        } else {
            accordionItem.toggle();

            if (!disableScrollIntoView && accordionItem.expanded) {
                this.scrollIntoView(ANIMATION_DURATION_MS + 1);
            }
        }

        this.isInitiallyCollapsed = false;
    }

    scrollIntoView(timeout = 1) {
        setTimeout(() => {
            this.elRef.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, timeout);
    }
}

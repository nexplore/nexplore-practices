import { CdkAccordionItem, CdkAccordionModule } from '@angular/cdk/accordion';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    ElementRef,
    inject,
    input,
    model,
    viewChild,
} from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { PuiIconArrowComponent } from '../icons/icon-arrow.component';
import { isElementVisibleInVerticalScrollView } from '../util/utils';

let nextUniqueId = 0;

const ANIMATION_DURATION_MS = 225;

type Variant = 'highlight' | 'white' | 'brand' | 'red' | 'very-light-secondary';

const headerVariantClassNames: Record<Variant, string> = {
    highlight:
        'bg-accent-strong aria-expanded:bg-accent hover:bg-surface-hover focus:bg-surface-hover aria-expanded:hover:bg-surface-hover aria-expanded:focus:bg-surface-hover',
    'very-light-secondary':
        'bg-secondary-tint aria-expanded:bg-secondary-tint hover:bg-surface-hover focus:bg-surface-hover aria-expanded:hover:bg-surface-hover aria-expanded:focus:bg-surface-hover',
    white: 'hover:bg-surface-subtle focus:bg-surface-subtle aria-expanded:hover:bg-surface-subtle aria-expanded:focus:bg-surface-subtle bg-surface aria-expanded:bg-surface',
    red: 'hover:bg-destructive-hover focus:bg-destructive-hover aria-expanded:hover:bg-destructive-hover aria-expanded:focus:bg-destructive-hover bg-destructive text-destructive-foreground',
    brand: 'bg-primary text-primary-foreground hover:bg-primary-hover focus:bg-primary-hover aria-expanded:hover:bg-primary-hover aria-expanded:focus:bg-primary-hover',
};

const bodyVariantClassNames: Record<Variant, string> = {
    highlight: 'bg-accent',
    'very-light-secondary': 'bg-secondary-tint',
    white: 'bg-surface',
    red: 'bg-destructive text-destructive-foreground',
    brand: 'bg-primary text-primary-foreground',
};

@Component({
    selector: 'pui-expansion-panel',
    templateUrl: './expansion-panel.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CdkAccordionModule, PuiIconArrowComponent, TranslateModule],
    host: { class: 'block' },
    styles: [
        // The body collapses by transitioning its single grid row between 0fr and 1fr, which animates to the content height.
        // The content is clipped while collapsed or animating, and unclipped once the expand transition has finished.
        `
            .pui-expansion-body {
                display: grid;
                grid-template-rows: 0fr;
                visibility: hidden;
                transition:
                    grid-template-rows ${ANIMATION_DURATION_MS}ms cubic-bezier(0.4, 0, 0.2, 1),
                    visibility ${ANIMATION_DURATION_MS}ms;
            }

            .pui-expansion-body > div {
                min-height: 0;
                overflow: hidden;
            }

            .pui-expansion-body.pui-expanded {
                grid-template-rows: 1fr;
                visibility: visible;
            }

            .pui-expansion-body.pui-expanded > div {
                animation: pui-expansion-unclip 0s ${ANIMATION_DURATION_MS}ms forwards;
            }

            @keyframes pui-expansion-unclip {
                to {
                    overflow: visible;
                }
            }

            @media (prefers-reduced-motion: reduce) {
                .pui-expansion-body {
                    transition: none;
                }

                .pui-expansion-body.pui-expanded > div {
                    animation: none;
                    overflow: visible;
                }
            }
        `,
    ],
})
export class PuiExpansionPanelComponent {
    private readonly _elRef = inject<ElementRef<HTMLElement>>(ElementRef);

    readonly accordionItem = viewChild.required(CdkAccordionItem);

    readonly contentRef = viewChild.required<ElementRef<HTMLElement>>('content');

    readonly id = input<string>((nextUniqueId++).toString());

    readonly heading = input('');

    readonly headingLevel = input<string | number>('2');

    readonly caption = input('');

    /** Whether the panel is expanded. Supports two-way binding `[(isExpanded)]`. */
    readonly isExpanded = model(false);

    readonly variant = input<Variant>('highlight');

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

    protected readonly headerClass = computed(
        () => `${this.compact() ? 'p-3' : 'p-6'} ${headerVariantClassNames[this.variant()] ?? ''}`,
    );

    protected readonly bodyClass = computed(() => bodyVariantClassNames[this.variant()] ?? '');

    protected readonly contentClass = computed(() => {
        const padding = this.addItemPadding() ? (this.compact() ? 'p-3' : 'p-6') : '';
        return `${padding} ${this.enableContentScroll() ? 'overflow-x-auto' : ''}`;
    });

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
    }

    scrollIntoView(timeout = 1) {
        setTimeout(() => {
            this._elRef.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, timeout);
    }
}

import { ChangeDetectionStrategy, Component, computed, ElementRef, input, viewChild } from '@angular/core';

const MOBILE_ORDER_CLASS_NAMES = {
    'right first': {
        right: 'order-1 md:order-2 mb-4 md:mb-0 md:pl-4',
        left: 'order-2 md:order-1',
    },
    'left first': { left: 'mb-4 md:mb-0', right: 'md:pl-4' },
};

const HORIZONTAL_DISTRIBUTION_CLASS_NAMES = {
    '50/50': { left: 'md:basis-1/2', right: 'md:basis-1/2' },
    '66/33': { left: 'md:basis-8/12', right: 'md:basis-4/12' },
};

@Component({
    selector: 'pui-two-column',
    templateUrl: './two-column-container.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-two-column' },
})
export class PuiTwoColumnLayoutComponent {
    readonly mobileOrder = input<'right first' | 'left first'>('right first');

    readonly horizontalDistribution = input<'50/50' | '66/33'>('66/33');

    readonly leftColumnContent = viewChild.required<ElementRef<HTMLDivElement>>('left');

    readonly rightColumnContent = viewChild.required<ElementRef<HTMLDivElement>>('right');

    protected readonly leftClass = computed(
        () =>
            `${MOBILE_ORDER_CLASS_NAMES[this.mobileOrder()]?.left ?? ''} ${HORIZONTAL_DISTRIBUTION_CLASS_NAMES[this.horizontalDistribution()]?.left ?? ''}`,
    );

    protected readonly rightClass = computed(
        () =>
            `${MOBILE_ORDER_CLASS_NAMES[this.mobileOrder()]?.right ?? ''} ${HORIZONTAL_DISTRIBUTION_CLASS_NAMES[this.horizontalDistribution()]?.right ?? ''}`,
    );
}

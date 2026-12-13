import { ChangeDetectionStrategy, Component, ElementRef, input, viewChild } from '@angular/core';

@Component({
    selector: 'pui-two-column',
    templateUrl: './two-column-container.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'pui-two-column',
        '[attr.data-distribution]': 'horizontalDistribution()',
        '[attr.data-order]': 'mobileOrder()',
    },
})
export class PuiTwoColumnLayoutComponent {
    readonly mobileOrder = input<'right first' | 'left first'>('right first');

    readonly horizontalDistribution = input<'50/50' | '66/33'>('66/33');

    readonly leftColumnContent = viewChild.required<ElementRef<HTMLDivElement>>('left');

    readonly rightColumnContent = viewChild.required<ElementRef<HTMLDivElement>>('right');
}

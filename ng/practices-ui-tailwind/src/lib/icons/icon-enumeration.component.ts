import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { PuiIconDirectiveBase } from './icon.directive';
import { IconSize, IconSizeInput } from './icon.interface';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-icon-enumeration',
    template: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 31 31">
        <g>
            <circle cx="15.5" cy="15.5" r="15.5" />
            <text
                class="fill-current font-medium"
                x="50%"
                y="50%"
                dominant-baseline="middle"
                text-anchor="middle"
            >
                <ng-content></ng-content>
            </text>
        </g>
    </svg>`,
})
export class PuiIconEnumerationComponent extends PuiIconDirectiveBase {
    readonly color = input<'highlight' | 'bgdark' | 'red' | 'green' | undefined>(undefined);

    protected override readonly hostClass = computed(
        () => `${colorClassNames(this.color())} overflow-hidden text-ellipsis whitespace-nowrap inline-flex`,
    );

    protected override getSizeClasses(size: IconSizeInput) {
        return {
            ...super.getSizeClasses(size),
            'h-8 w-8': size === IconSize.NONE,
        };
    }
}

function colorClassNames(color: 'highlight' | 'bgdark' | 'red' | 'green' | undefined): string {
    switch (color) {
        case 'bgdark':
            return 'fill-surface-inverse-overlay text-surface-inverse-foreground';
        case 'red':
            return 'fill-destructive text-destructive-foreground';
        case 'green':
            return 'fill-success text-success-foreground';
        default:
            return 'fill-accent text-accent-foreground';
    }
}

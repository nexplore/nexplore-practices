import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { PuiIconDirectiveBase } from './icon.directive';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-icon-enumeration',
    host: {
        class: 'pui-icon-enumeration',
        '[attr.data-color]': "color() ?? 'highlight'",
    },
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
}

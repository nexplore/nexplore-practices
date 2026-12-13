import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { PuiIconComponent } from '@nexplore/practices-ui-tailwind';

type Variant = 'left-arrow' | 'right-arrow';

@Component({
    selector: 'pui-button-arrows',
    templateUrl: './button-arrows.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconComponent],
    host: {
        class: 'pui-button-arrows',
        '[attr.data-variant]': 'variant()',
    },
})
export class PuiButtonArrowsComponent {
    readonly variant = input<Variant>('right-arrow');
}

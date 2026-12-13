import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PuiIconComponent } from '@nexplore/practices-ui-tailwind';

@Component({
    selector: 'pui-arrow-link',
    templateUrl: './arrow-link.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconComponent, RouterLink],
    host: { class: 'pui-arrow-link' },
})
export class PuiArrowLinkComponent {
    readonly routerLink = input<string | undefined>(undefined);

    readonly label = input<string | undefined>(undefined);
}

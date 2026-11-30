import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PuiIconGoNextComponent } from '../icons/icon-go-next.component';

@Component({
    standalone: true,
    selector: 'pui-arrow-link',
    templateUrl: './arrow-link.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconGoNextComponent, RouterLink],
})
export class PuiArrowLinkComponent {
    readonly routerLink = input<string | undefined>(undefined);

    readonly label = input<string | undefined>(undefined);
}

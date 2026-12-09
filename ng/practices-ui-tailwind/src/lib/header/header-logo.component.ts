import { ChangeDetectionStrategy, Component, HostListener, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-header-logo',
    templateUrl: './header-logo.component.html',
    imports: [RouterLink],
})
export class PuiHeaderLogoComponent {
    @HostListener('click', ['$event'])
    onItemClick(ev: MouseEvent) {
        const element = ev.composedPath().find((t) => t instanceof HTMLAnchorElement) as HTMLAnchorElement;
        if (element) {
            this.clickLink.emit(ev);
        }
    }

    readonly link = input('/');

    readonly image = input('');

    readonly alt = input('');

    readonly caption = input('');

    readonly clickLink = output<MouseEvent>();
}

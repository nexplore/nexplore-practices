import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-header-logo',
    templateUrl: './header-logo.component.html',
    imports: [RouterLink],
    host: {
        class: 'pui-header-logo',
        '(click)': 'onItemClick($event)',
    },
})
export class PuiHeaderLogoComponent {
    protected onItemClick(ev: MouseEvent) {
        if (ev.composedPath().some((t) => t instanceof HTMLAnchorElement)) {
            this.clickLink.emit(ev);
        }
    }

    readonly link = input('/');

    readonly image = input('');

    readonly alt = input('');

    readonly caption = input('');

    readonly clickLink = output<MouseEvent>();
}

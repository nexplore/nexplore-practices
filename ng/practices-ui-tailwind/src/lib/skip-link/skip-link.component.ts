import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { PuiIconGoNextComponent } from '../icons/icon-go-next.component';

@Component({
    selector: 'pui-skip-link',
    imports: [PuiIconGoNextComponent],
    templateUrl: './skip-link.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-skip-link' },
})
export class PuiSkipLinkComponent {
    readonly href = input('');

    onClick(ev: Event) {
        if (this.href()?.startsWith('#')) {
            setTimeout(() => {
                document.querySelector<HTMLElement>(this.href())?.focus();
            });
            ev.preventDefault();
        }
    }
}

import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { PuiIconComponent } from '../icons/icon.component';

@Component({
    selector: 'pui-skip-link',
    imports: [PuiIconComponent],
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

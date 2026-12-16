import { ChangeDetectionStrategy, Component, DOCUMENT, inject, input } from '@angular/core';
import { PuiIconComponent } from '../icons/icon.component';

@Component({
    selector: 'pui-skip-link',
    imports: [PuiIconComponent],
    templateUrl: './skip-link.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'pui-skip-link' },
})
export class PuiSkipLinkComponent {
    private readonly document = inject(DOCUMENT);
    readonly href = input('');

    protected onClick(event: MouseEvent) {
        const href = this.href();
        if (!href.startsWith('#') || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        const target = this.document.getElementById(href.slice(1));
        if (!target) return;
        event.preventDefault();
        target.focus();
    }
}

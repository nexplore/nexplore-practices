import { ChangeDetectionStrategy, Component, inject, model } from '@angular/core';
import { PuiShellResponsiveDirective, ShellCore } from '../shell-core/shell-core';
import { injectLabel } from '../labels/labels';
@Component({
    selector: 'pui-split-shell',
    changeDetection: ChangeDetectionStrategy.OnPush,
    hostDirectives: [PuiShellResponsiveDirective],
    host: { class: 'pui-split-shell', '[attr.data-detail]': 'detail()' },
    template: `<div class="pui-split-frame">
        <aside #list tabindex="-1"><ng-content select="[puiSplitMaster]" /></aside>
        <main #main tabindex="-1">
            @if (core.compact()) {
                <button type="button" (click)="back(list)">{{ label('Practices.Blocks_back') }}</button>
            }
            <ng-content />
        </main>
    </div>`,
})
export class PuiSplitShellComponent {
    readonly core = inject(ShellCore);
    readonly detail = model(false);
    readonly label = injectLabel();
    back(list: HTMLElement) {
        this.detail.set(false);
        requestAnimationFrame(() => list.focus());
    }
}

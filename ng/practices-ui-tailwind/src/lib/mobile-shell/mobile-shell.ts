import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PuiShellResponsiveDirective } from '../shell-core/shell-core';
@Component({
    selector: 'pui-mobile-shell',
    changeDetection: ChangeDetectionStrategy.OnPush,
    hostDirectives: [PuiShellResponsiveDirective],
    host: { class: 'pui-mobile-shell' },
    template: `<div class="pui-mobile-frame">
        <header><ng-content select="[puiTopBar]" /></header>
        <main><ng-content /></main>
        <ng-content select="pui-bottom-nav" />
    </div>`,
})
export class PuiMobileShellComponent {}

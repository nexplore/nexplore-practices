import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import {
    PuiShellResponsiveDirective,
    ShellCore,
    PuiShellToggleDirective,
    PuiSidebarShortcutDirective,
} from '../shell-core/shell-core';
import { PuiIconComponent } from '../icons/icon.component';
import { injectLabel } from '../labels/labels';
import { PuiSheetComponent } from '../sheet/sheet';
@Component({
    selector: 'pui-topnav-shell',
    changeDetection: ChangeDetectionStrategy.OnPush,
    hostDirectives: [PuiShellResponsiveDirective, PuiSidebarShortcutDirective],
    imports: [PuiShellToggleDirective, PuiIconComponent, PuiSheetComponent],
    host: { class: 'pui-topnav-shell' },
    template: ` <button type="button" class="pui-skip" (click)="main.focus()">
            {{ label('Practices.Blocks_skip') }}
        </button>
        <header>
            @if (core.compact()) {
                <button type="button" puiShellToggle="start" [attr.aria-label]="label('Practices.Blocks_menu')">
                    <pui-icon name="menu" />
                </button>
            }
            <ng-content select="[puiTopBar]" /><pui-sheet
                [inline]="!core.compact()"
                [open]="core.open('start')"
                (openChange)="core.collapse('start')"
                ><ng-content select="pui-menubar,[puiNavigation]"
            /></pui-sheet>
        </header>
        <div class="pui-topnav-layout">
            <ng-content select="pui-sidebar:not([side=end])" />
            <main #main tabindex="-1"><ng-content /></main>
            <ng-content select="pui-sidebar[side=end]" />
        </div>`,
})
export class PuiTopnavShellComponent {
    readonly core = inject(ShellCore);
    readonly label = injectLabel();
}

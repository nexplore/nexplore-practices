import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NavigationCore } from '../navigation-core/navigation-core';
import { PuiNavLinkDirective, PuiNavLabelComponent } from '../nav-link/nav-link';
import { PuiSheetComponent } from '../sheet/sheet';
import { injectLabel } from '../labels/labels';
import { PuiIconComponent } from '../icons/icon.component';
@Component({
    selector: 'pui-bottom-nav',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiNavLinkDirective, PuiNavLabelComponent, PuiSheetComponent, PuiIconComponent],
    host: { class: 'pui-bottom-nav' },
    template: `<nav [attr.aria-label]="label('Practices.Blocks_nav')">
        @for (node of primary(); track node.id) {
            <a [puiNavLink]="node" [core]="core()"><pui-nav-label /></a>
        }
        @if (overflow().length) {
            <button type="button" (click)="more.open.set(true)" aria-haspopup="dialog">
                <pui-icon name="more" />{{ label('Practices.Blocks_more') }}
            </button>
            <pui-sheet
                #more
                side="bottom"
                titleKey="Practices.Blocks_more"
            >
                @for (node of overflow(); track node.id) {
                    <a
                        [puiNavLink]="node"
                        [core]="core()"
                        [attr.tabindex]="node.disabled ? -1 : 0"
                        (click)="!node.disabled && more.open.set(false)"
                        (keydown.enter)="!node.disabled && more.open.set(false)"
                        ><pui-nav-label
                    /></a>
                }
            </pui-sheet>
        }
    </nav>`,
})
export class PuiBottomNavComponent {
    readonly label = injectLabel();
    readonly core = input.required<NavigationCore>();
    readonly primary = computed(() =>
        this.core().nodes().length > 5 ? this.core().nodes().slice(0, 4) : this.core().nodes(),
    );
    readonly overflow = computed(() => this.core().nodes().slice(this.primary().length));
}

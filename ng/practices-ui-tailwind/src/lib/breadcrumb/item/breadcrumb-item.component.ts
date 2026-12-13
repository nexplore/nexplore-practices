import { A11yModule } from '@angular/cdk/a11y';
import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { PuiIconComponent } from '../../icons/icon.component';
import { PuiLabelPipe } from '../../labels/label.pipe';

@Component({
    selector: 'pui-breadcrumb-item',
    templateUrl: './breadcrumb-item.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiLabelPipe, PuiIconComponent, RouterLink, RouterLinkActive, NgTemplateOutlet, A11yModule],
    host: {
        role: 'listitem',
        class: 'pui-breadcrumb-item',
    },
})
export class PuiBreadcrumbItemComponent {
    private readonly _router = inject(Router, { optional: true });

    readonly routerLink = input<string | string[] | null | undefined>(undefined);

    readonly active = input(false);

    readonly href = input<string | null | undefined>(null);

    readonly target = input<string | null | undefined>(null);

    readonly rel = input<string | null | undefined>(null);

    readonly hasHomeIcon = input<boolean | null>(null);

    /** @internal For debugging and diagnostics only (Angular DevTools). */
    readonly data = input<unknown>(undefined);

    protected readonly renderType = computed(() => {
        if (this.href()) {
            return 'anchor';
        }
        const routerLink = this.routerLink();
        if (routerLink !== undefined && routerLink !== null) {
            return 'routerLink';
        }
        return 'default';
    });

    protected readonly isHome = computed(() => {
        const hasHomeIcon = this.hasHomeIcon();
        if (hasHomeIcon !== null && hasHomeIcon !== undefined) {
            return hasHomeIcon;
        }

        const routerLink = this.routerLink();
        if (Array.isArray(routerLink)) {
            const tree = this._router?.createUrlTree(routerLink);
            if (tree) {
                return tree.toString() === '/';
            }
            return routerLink.length === 0;
        }
        return routerLink === '/';
    });
}

import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { PuiIconArrowBreadcrumbComponent } from '../../icons/icon-arrow-breadcrumb.component';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-side-navigation-item',
    templateUrl: './side-navigation-item.component.html',
    imports: [PuiIconArrowBreadcrumbComponent, RouterLink, RouterLinkActive, NgTemplateOutlet],
    host: {
        class: 'flex gap-2 items-center outline-hidden bg-surface',
        role: 'listitem',
    },
})
export class PuiSideNavigationItemComponent {
    /** Renders a router link, or a button if `null` */
    readonly routerLink = input<string | string[] | null>('');

    /** Renders an anchor with this href instead of a router link */
    readonly href = input<string | null>(null);

    readonly target = input<string | null>(null);

    readonly rel = input<string | null>(null);

    readonly active = input(false);

    readonly expanded = input(false);

    readonly canExpand = input(false);

    readonly autofocus = input(false);

    readonly activate = output<Event>();

    /** @internal For debugging and diagnostics only (Angular Dev tools)  */
    readonly data = input<unknown>(undefined);

    /** Whether the router link matches the current url */
    protected readonly isRouteActive = signal(false);

    protected readonly isActive = computed(() => this.active() || this.isRouteActive());

    protected readonly stateClassNames = computed(() => {
        const expanded = this.expanded();
        const isActive = this.isActive();
        return [
            !expanded && !isActive ? 'font-light hover:text-surface-foreground' : '',
            expanded || isActive ? 'text-primary' : '',
            isActive ? 'bg-secondary-subtle font-medium' : '',
            expanded ? 'font-normal' : '',
        ]
            .filter(Boolean)
            .join(' ');
    });
}

import { NgClass, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, HostBinding, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { PuiIconArrowBreadcrumbComponent } from '../../icons/icon-arrow-breadcrumb.component';

@Component({
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'pui-side-navigation-item',
    templateUrl: './side-navigation-item.component.html',
    imports: [
        NgClass,
        TranslateModule,
        TranslateModule,
        PuiIconArrowBreadcrumbComponent,
        RouterLink,
        RouterLinkActive,
        NgTemplateOutlet,
    ],
})
export class PuiSideNavigationItemComponent {
    @HostBinding('class')
    readonly className = 'flex gap-2 items-center outline-hidden bg-white';

    @HostBinding('attr.role')
    readonly role = 'listitem';

    readonly routerLink = input<string | string[]>('');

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

    isRouteActive = false;
}

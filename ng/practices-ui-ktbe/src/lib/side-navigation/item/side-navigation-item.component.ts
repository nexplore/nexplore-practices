import { NgClass, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, HostBinding, Input, Output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { PuibeIconArrowBreadcrumbComponent } from '../../icons/icon-arrow-breadcrumb.component';
import { IconSize } from '../../icons/icon.interface';

@Component({
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    selector: 'puibe-side-navigation-item',
    templateUrl: './side-navigation-item.component.html',
    imports: [NgClass, PuibeIconArrowBreadcrumbComponent, RouterLink, RouterLinkActive, NgTemplateOutlet],
})
export class PuibeSideNavigationItemComponent {
    public readonly IconSize = IconSize;

    @HostBinding('class')
    public readonly className = 'flex gap-2 items-center outline-hidden bg-white';

    @HostBinding('attr.role')
    public readonly role = 'listitem';

    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: routerLink input type (like Angular's RouterLink commands), see #161
    @Input() public routerLink: string | any[];

    @Input() public href: string;

    @Input() public target: string;

    @Input() public rel: string;

    @Input() public active: boolean;

    @Input() public expanded: boolean;

    @Input() public canExpand: boolean;

    @Input() public autofocus: boolean;

    @Output() public activate = new EventEmitter<Event>();

    /** @internal For debugging and diagnostics only (Angular Dev tools)  */
    @Input()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- public API: route data of an exported component, see #161
    public data: any;

    public isRouteActive: boolean;
}

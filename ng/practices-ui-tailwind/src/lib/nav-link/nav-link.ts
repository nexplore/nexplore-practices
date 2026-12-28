import { ChangeDetectionStrategy, Component, Directive, inject, input } from '@angular/core';
import { ShellCore } from '../shell-core/shell-core';
import { Router } from '@angular/router';
import { NavNode, NavigationCore } from '../navigation-core/navigation-core';
import { PuiIconComponent } from '../icons/icon.component';
import { injectLabel } from '../labels/labels';
@Directive({
    selector: '[puiNavLink]',
    host: {
        class: 'pui-nav-link',
        '[attr.href]': 'href()',
        '[attr.title]': 'label(node().label)',
        '[attr.aria-current]': "core().active(node())?'page':null",
        '[attr.aria-disabled]': 'node().disabled||null',
        '(click)': 'activate($event)',
        '(keydown)': 'onKeydown($event)',
    },
})
export class PuiNavLinkDirective {
    readonly node = input.required<NavNode>({ alias: 'puiNavLink' });
    readonly core = input.required<NavigationCore>();
    readonly label = injectLabel();
    private readonly router = inject(Router, { optional: true });
    private readonly shell = inject(ShellCore, { optional: true });
    href() {
        const node = this.node();
        return node.disabled
            ? null
            : node.routerLink && this.router
              ? this.router.serializeUrl(
                    this.router.createUrlTree([node.routerLink], { queryParams: node.queryParams })
                )
              : (node.href ?? node.routerLink ?? '#');
    }
    protected onKeydown(event: KeyboardEvent) {
        if (event.key === ' ' && !event.repeat && !event.defaultPrevented) this.activate(event);
    }
    activate(event: MouseEvent | KeyboardEvent) {
        const node = this.node();
        if (node.disabled) {
            event.preventDefault();
            return;
        }
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        if (node.routerLink && this.router) {
            event.preventDefault();
            void this.router.navigate([node.routerLink], { queryParams: node.queryParams });
        } else if (!node.href && !node.routerLink) {
            event.preventDefault();
            if (node.children?.length) this.core().toggle(node.id);
        }
        this.core().select(node);
        const drawer = this.shell?.drawer();
        if (drawer && !node.children?.length) this.shell?.collapse(drawer);
    }
}
@Component({
    selector: 'pui-nav-label',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconComponent],
    host: { class: 'pui-nav-caption' },
    template: `@if (node().icon; as icon) {
            <pui-icon [name]="icon" />
        }
        <span class="pui-nav-label">{{ label(node().label) }}</span>
        @if (core().badge(node()) != null) {
            <small [attr.data-tone]="node().tone">{{ core().badge(node()) }}</small>
        }`,
})
export class PuiNavLabelComponent {
    private readonly link = inject(PuiNavLinkDirective);
    readonly core = this.link.core;
    readonly node = this.link.node;
    readonly label = injectLabel();
}

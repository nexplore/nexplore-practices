import { ChangeDetectionStrategy, Component, computed, ElementRef, input, viewChildren } from '@angular/core';
import { NavigationCore, NavNode } from '../navigation-core/navigation-core';
import { PuiNavLinkDirective, PuiNavLabelComponent } from '../nav-link/nav-link';
import { PuiIconComponent } from '../icons/icon.component';
import { injectLabel } from '../labels/labels';
import { PuiLayoutMotionDirective } from '../common/layout-motion.directive';
interface Row {
    node: NavNode;
    depth: number;
    parent?: string;
}
@Component({
    selector: 'pui-nav-tree',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiNavLinkDirective, PuiNavLabelComponent, PuiIconComponent, PuiLayoutMotionDirective],
    host: { class: 'pui-nav-tree' },
    template: `<nav [attr.aria-label]="label('Practices.Blocks_nav')">
        <ul puiLayoutMotion>
            @for (row of rows(); track row.node.id; let index = $index) {
                <li [style.padding-inline-start.em]="row.depth">
                    @if (row.node.children?.length) {
                        <button
                            type="button"
                            [disabled]="row.node.disabled"
                            [attr.aria-label]="label(row.node.label)"
                            [attr.aria-expanded]="expanded(row.node.id)"
                            (click)="core().toggle(row.node.id)"
                        >
                            <pui-icon [name]="expanded(row.node.id) ? 'chevron-down' : 'chevron-right'" />
                        </button>
                    }
                    <a
                        #link
                        [puiNavLink]="row.node"
                        [core]="core()"
                        [attr.tabindex]="row.node.disabled ? -1 : 0"
                        [attr.aria-expanded]="row.node.children?.length ? expanded(row.node.id) : null"
                        (keydown)="key($event, index)"
                        ><pui-nav-label
                    /></a>
                </li>
            }
        </ul>
    </nav>`,
})
export class PuiNavTreeComponent {
    readonly core = input.required<NavigationCore>();
    readonly label = injectLabel();
    readonly links = viewChildren('link', { read: ElementRef });
    expanded(id: string) {
        return this.core().expanded().includes(id);
    }
    readonly rows = computed(() => {
        const rows: Row[] = [];
        const visit = (nodes: readonly NavNode[], depth = 0, parent?: string) => {
            for (const node of nodes) {
                rows.push({ node, depth, parent });
                if (this.expanded(node.id)) visit(node.children ?? [], depth + 1, node.id);
            }
        };
        visit(this.core().nodes());
        return rows;
    });
    key(event: KeyboardEvent, index: number) {
        const rows = this.rows();
        const { node, parent } = rows[index];
        let next = index;
        const key = event.key;
        if (key === 'ArrowRight' && node.children?.length) {
            if (this.expanded(node.id)) next++;
            else this.core().toggle(node.id);
        } else if (key === 'ArrowLeft') {
            if (this.expanded(node.id)) this.core().toggle(node.id);
            else next = rows.findIndex((row) => row.node.id === parent);
        } else if (key === 'Home') next = 0;
        else if (key === 'End') next = rows.length - 1;
        else if (key === 'ArrowUp' || key === 'ArrowDown') next += key === 'ArrowUp' ? -1 : 1;
        else if (key.length === 1 && key.trim()) {
            next = rows.findIndex((_, offset) =>
                this.label(rows[(index + 1 + offset) % rows.length].node.label)
                    .toLowerCase()
                    .startsWith(key.toLowerCase()),
            );
            if (next >= 0) next = (index + 1 + next) % rows.length;
        } else return;
        event.preventDefault();
        while (rows[next]?.node.disabled) next += key === 'ArrowUp' || key === 'End' ? -1 : 1;
        this.links()[next]?.nativeElement.focus();
    }
}

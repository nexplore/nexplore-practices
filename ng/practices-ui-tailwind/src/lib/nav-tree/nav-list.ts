import { ChangeDetectionStrategy, Component, Directive, ElementRef, inject, model } from '@angular/core';
import { PuiIconComponent } from '../icons/icon.component';

@Component({
    selector: 'pui-nav-group',
    host: { class: 'pui-nav-group' },
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiIconComponent],
    template: `<details puiNavGroup #group [open]="open()" (toggle)="open.set(group.open)">
        <summary>
            <pui-icon [name]="open() ? 'chevron-down' : 'chevron-right'" />
            <ng-content select="[puiNavHeading]" />
        </summary>
        <div><ng-content /></div>
    </details>`,
})
export class PuiNavGroupComponent {
    readonly open = model(false);
}

const entries = 'details[puiNavGroup] > summary, a[puiNavItem][href], button[puiNavItem]:enabled';

@Directive({
    selector: 'nav[puiNavList]',
    host: { class: 'pui-nav-list', '(keydown)': 'navigate($event)' },
})
export class PuiNavListDirective {
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

    navigate(event: KeyboardEvent) {
        const current = event.target;
        if (
            event.defaultPrevented ||
            event.altKey ||
            event.ctrlKey ||
            event.metaKey ||
            event.shiftKey ||
            !(current instanceof HTMLElement) ||
            !current.matches(entries) ||
            current.closest('nav') !== this.host
        )
            return;
        const group = current.closest('details[puiNavGroup]');
        const isSummary = current.matches('summary');
        if (event.key === 'ArrowLeft') {
            if (isSummary && group?.hasAttribute('open')) group.removeAttribute('open');
            else {
                const parent = isSummary ? group?.parentElement?.closest('details[puiNavGroup]') : group;
                if (!parent || !this.host.contains(parent)) return;
                parent.querySelector<HTMLElement>(':scope > summary')?.focus();
            }
        } else if (event.key === 'ArrowRight' && isSummary && group) {
            if (!group.hasAttribute('open')) group.setAttribute('open', '');
            else
                this.visible()
                    .find((item) => item !== current && group.contains(item))
                    ?.focus();
        } else {
            if (!['Home', 'End', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
            const items = this.visible();
            const index = items.indexOf(current);
            if (index < 0) return;
            const next: Record<string, number> = {
                Home: 0,
                End: items.length - 1,
                ArrowUp: index - 1,
                ArrowDown: index + 1,
            };
            items[next[event.key]]?.focus();
        }
        event.preventDefault();
    }

    private visible() {
        return Array.from(this.host.querySelectorAll<HTMLElement>(entries)).filter((item) => {
            if (item.closest('nav') !== this.host || item.closest('[hidden], [inert], [aria-disabled="true"]'))
                return false;
            const container = item.localName === 'summary' ? item.parentElement?.parentElement : item.parentElement;
            return (
                !container?.closest('details:not([open])') &&
                (!item.checkVisibility || item.checkVisibility({ visibilityProperty: true }))
            );
        });
    }
}

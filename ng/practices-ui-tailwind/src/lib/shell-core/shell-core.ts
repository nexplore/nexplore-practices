import { computed, DestroyRef, Directive, ElementRef, inject, Injectable, input, signal } from '@angular/core';
import { PuiActionRegistry } from '../actions/registry';
import { PuiObserveSizeDirective } from '../util/observe-size.directive';
export type ShellTier = 'compact' | 'medium' | 'expanded' | 'wide';
export function shellTier(width: number, rem = 16): ShellTier {
    return width < 37.5 * rem ? 'compact' : width < 56.25 * rem ? 'medium' : width < 75 * rem ? 'expanded' : 'wide';
}
@Injectable()
export class ShellCore {
    readonly tier = signal<ShellTier>('wide');
    readonly activePane = signal('main');
    readonly collapsed = signal<Record<string, boolean>>({});
    readonly drawer = signal<string | null>(null);
    readonly compact = computed(() => this.tier() === 'compact');
    private trigger?: HTMLElement;
    resize(tier: ShellTier) {
        if (tier === this.tier()) return;
        this.drawer.set(null);
        this.activePane.set('main');
        this.trigger = undefined;
        this.tier.set(tier);
    }
    overlay(name: string) {
        return this.compact() || (name === 'end' && this.tier() === 'medium');
    }
    open(name: string) {
        return this.overlay(name) ? this.drawer() === name : !this.collapsed()[name];
    }
    toggle(name: string, trigger?: HTMLElement) {
        if (this.open(name)) {
            this.collapse(name);
            return;
        }
        this.activePane.set(name);
        if (this.overlay(name)) {
            this.trigger = trigger;
            this.drawer.set(name);
        } else this.collapsed.update((state) => ({ ...state, [name]: false }));
    }
    collapse(name: string) {
        if (this.overlay(name)) {
            if (this.drawer() === name) {
                this.drawer.set(null);
                this.trigger?.focus();
            }
        } else this.collapsed.update((state) => ({ ...state, [name]: true }));
        this.activePane.set('main');
    }
}
@Directive({
    selector: '[puiShellResponsive]',
    providers: [ShellCore],
    exportAs: 'puiShellResponsive',
    hostDirectives: [PuiObserveSizeDirective],
    host: { class: 'pui-shell-responsive', '[attr.data-tier]': 'core.tier()' },
})
export class PuiShellResponsiveDirective {
    readonly core = inject(ShellCore);
    constructor() {
        const root = inject(ElementRef<HTMLElement>).nativeElement.ownerDocument.documentElement;
        inject(PuiObserveSizeDirective).puiObserveSize.subscribe(({ width }) => {
            this.core.resize(shellTier(width, parseFloat(getComputedStyle(root).fontSize) || 16));
        });
    }
}
let sidebarNumber = 0;
@Directive({
    selector: '[puiSidebarShortcut]',
    host: { class: 'pui-sidebar-shortcut' },
})
export class PuiSidebarShortcutDirective {
    constructor() {
        const core = inject(ShellCore);
        const scope = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
        const remove = inject(PuiActionRegistry).register({
            id: 'pui.sidebar.' + ++sidebarNumber,
            title: 'Practices.Blocks_toggleSidebar',
            shortcut: 'mod+b',
            surfaces: ['shortcut'],
            annotations: { readOnlyHint: true },
            scope,
            run: () => {
                const target = scope.ownerDocument.activeElement;
                core.toggle('start', target instanceof HTMLElement ? target : scope);
            },
        });
        inject(DestroyRef).onDestroy(remove);
    }
}
@Directive({
    selector: '[puiShellRegion]',
    host: {
        class: 'pui-shell-region',
        '[attr.data-region]': 'name()',
        '[hidden]': '!core.open(name())',
        '(focusin)': 'core.activePane.set(name())',
    },
})
export class PuiShellRegionDirective {
    readonly core = inject(ShellCore);
    readonly name = input.required<string>({ alias: 'puiShellRegion' });
}
@Directive({
    selector: '[puiShellToggle]',
    host: {
        class: 'pui-shell-toggle',
        '[attr.aria-expanded]': 'core.open(name())',
        '(click)': 'core.toggle(name(), trigger)',
    },
})
export class PuiShellToggleDirective {
    protected readonly trigger = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    readonly core = inject(ShellCore);
    readonly name = input('start', { alias: 'puiShellToggle' });
}
@Directive({
    selector: '[puiShellCollapse]',
    host: { class: 'pui-shell-collapse', '(click)': 'core.collapse(name())' },
})
export class PuiShellCollapseDirective {
    readonly core = inject(ShellCore);
    readonly name = input('start', { alias: 'puiShellCollapse' });
}
@Directive({
    selector: '[puiShellBreakpoint]',
    host: { class: 'pui-shell-breakpoint', '[hidden]': '!tiers().includes(core.tier())' },
})
export class PuiShellBreakpointDirective {
    readonly core = inject(ShellCore);
    readonly tiers = input.required<readonly ShellTier[]>({ alias: 'puiShellBreakpoint' });
}

import { computed, isSignal, signal, Signal } from '@angular/core';
import type { Routes, Params } from '@angular/router';

export interface NavNode {
    id: string;
    label: string;
    icon?: string;
    href?: string;
    routerLink?: string;
    queryParams?: Params;
    badge?: string | number | Signal<string | number>;
    tone?: 'neutral' | 'info' | 'warning' | 'destructive';
    disabled?: boolean;
    hidden?: boolean;
    children?: readonly NavNode[];
    meta?: unknown;
    action?: () => void;
}
export interface NavGroup {
    id: string;
    label: string;
    collapsible?: boolean;
    items: readonly NavNode[];
}
export type NavVisibilityHook = (node: NavNode) => boolean | Signal<boolean>;
export interface NavigationOptions {
    visible?: NavVisibilityHook;
    match?: 'exact' | 'prefix' | ((node: NavNode, url: string) => boolean);
    expanded?: readonly string[];
    persist?: (ids: string[]) => void;
}
export function fromRouterConfig(routes: Routes, parent = ''): NavNode[] {
    return routes.flatMap((route) => {
        if (route.redirectTo != null || route.path == null || route.path.includes(':') || route.path.includes('*'))
            return [];
        const path = route.path ? `${parent}/${route.path}` : parent;
        const children = fromRouterConfig(route.children ?? [], path);
        const title = route.data?.['label'] ?? (typeof route.title === 'string' ? route.title : route.path);
        return title
            ? [
                  {
                      id: route.data?.['id'] ?? (path || '/'),
                      label: title,
                      routerLink: path || '/',
                      children,
                      hidden: route.data?.['hidden'],
                  },
              ]
            : children;
    });
}
export class NavigationCore {
    readonly url = signal('');
    readonly expanded = signal<readonly string[]>([]);
    readonly nodes = computed(() => this.filter(isSignal(this.source) ? this.source() : this.source));
    constructor(
        private readonly source: readonly NavNode[] | Signal<readonly NavNode[]>,
        private readonly options: NavigationOptions = {},
    ) {
        this.expanded.set(options.expanded ?? []);
    }
    private filter(nodes: readonly NavNode[]): NavNode[] {
        return nodes
            .filter((node) => {
                const allowed = this.options.visible?.(node) ?? true;
                return !node.hidden && (isSignal(allowed) ? allowed() : allowed);
            })
            .map((node) => ({ ...node, children: this.filter(node.children ?? []) }));
    }
    active(node: NavNode) {
        const match = this.options.match;
        const url = this.url();
        const target = node.routerLink ?? node.href ?? node.id;
        return typeof match === 'function'
            ? match(node, url)
            : url === target || (match === 'prefix' && url.startsWith(target + '/'));
    }
    toggle(id: string) {
        this.expanded.update((ids) => (ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]));
        this.options.persist?.([...this.expanded()]);
    }
    select(node: NavNode) {
        if (node.disabled) return;
        this.url.set(node.routerLink ?? node.href ?? node.id);
        node.action?.();
    }
    badge(node: NavNode) {
        return isSignal(node.badge) ? node.badge() : node.badge;
    }
}

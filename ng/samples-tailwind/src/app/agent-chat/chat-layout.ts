import { MediaMatcher } from '@angular/cdk/layout';
import { computed, DestroyRef, inject, Injectable, linkedSignal, signal } from '@angular/core';
import { Router, UrlTree } from '@angular/router';
import type { PuiChatController } from '@nexplore/practices-ui-tailwind';

function isChat(url?: UrlTree) {
    return url?.root.children.primary?.segments[0]?.path === 'agent-chat';
}

/** Only layout state is eager. The conversation and its transports belong to the deferred view. */
@Injectable({ providedIn: 'root' })
export class ChatLayout {
    private readonly router = inject(Router);
    private readonly screen = inject(MediaMatcher).matchMedia('(min-width: 64rem)');
    private readonly wide = signal(this.screen.matches);
    readonly canDock = this.wide.asReadonly();
    readonly page = computed(() => isChat(this.router.lastSuccessfulNavigation()?.finalUrl));
    readonly returnUrl = computed(() => {
        const previous = this.router.lastSuccessfulNavigation()?.previousNavigation?.finalUrl;
        return previous && !isChat(previous) ? previous : this.router.parseUrl('/');
    });
    // A visit to the full page opens the dock on wide screens. Other routes keep the user's choice.
    private readonly expanded = linkedSignal<boolean, boolean>({
        source: this.page,
        computation: (page, previous) => (page ? this.canDock() : (previous?.value ?? false)),
    });
    readonly mode = computed(() => {
        const expanded = this.expanded();
        return this.page() ? 'page' : this.canDock() && expanded ? 'panel' : 'minimized';
    });
    readonly visible = computed(() => this.mode() !== 'minimized');
    private readonly session = signal<{ chat: PuiChatController; single: boolean } | undefined>(undefined);
    readonly status = computed(() => this.session()?.chat.status());
    readonly started = computed(() => !!this.session()?.chat.messages().length);
    readonly single = computed(
        () =>
            this.session()?.single ??
            this.router.lastSuccessfulNavigation()?.finalUrl?.queryParams?.package === 'single'
    );
    readonly packageQuery = computed(() => (this.single() ? { package: 'single' } : null));

    constructor() {
        const resize = () => this.wide.set(this.screen.matches);
        this.screen.addEventListener('change', resize);
        inject(DestroyRef).onDestroy(() => this.screen.removeEventListener('change', resize));
    }

    attach(chat: PuiChatController, destroy: DestroyRef) {
        this.session.set({ chat, single: this.single() });
        destroy.onDestroy(() => this.session.set(undefined));
    }

    toggle() {
        if (!this.canDock()) {
            void this.router.navigate(['/agent-chat'], { queryParams: this.packageQuery() });
        } else {
            this.expanded.update((open) => !open);
        }
    }

    minimize() {
        this.expanded.set(false);
    }
}

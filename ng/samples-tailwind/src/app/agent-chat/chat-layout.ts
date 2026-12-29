import { MediaMatcher } from '@angular/cdk/layout';
import { Location } from '@angular/common';
import { computed, DestroyRef, DOCUMENT, inject, Injectable, linkedSignal, signal } from '@angular/core';
import { Router, UrlTree } from '@angular/router';
import type { PuiChatController, PuiChatLayout, PuiChatPlacement } from '@nexplore/practices-ui-tailwind';

const preferenceKey = 'guide-chat-layout';

function viewport(query: string) {
    const media = inject(MediaMatcher).matchMedia(query);
    const matches = signal(media.matches);
    const resize = () => matches.set(media.matches);
    media.addEventListener('change', resize);
    inject(DestroyRef).onDestroy(() => media.removeEventListener('change', resize));
    return matches.asReadonly();
}

function readPreferences(host: Window | null) {
    try {
        const value: unknown = JSON.parse(host?.localStorage.getItem(preferenceKey) ?? 'null');
        if (value && typeof value === 'object') {
            const pinned = 'pinned' in value && value.pinned === true;
            const width =
                'width' in value && typeof value.width === 'number' && Number.isFinite(value.width) ? value.width : 28;
            return { pinned, width, open: pinned && !('minimized' in value && value.minimized === true) };
        }
    } catch {
        // Layout still works when storage is unavailable.
    }
    return { pinned: false, width: 28, open: false };
}

function isChat(url?: UrlTree) {
    return url?.root.children.primary?.segments[0]?.path === 'agent-chat';
}

/** Only layout state is eager. The conversation and its transports belong to the deferred view. */
@Injectable({ providedIn: 'root' })
export class ChatLayout {
    private readonly router = inject(Router);
    private readonly location = inject(Location);
    private readonly document = inject(DOCUMENT);
    private readonly host = this.document.defaultView;
    private readingPosition?: { url: string; top: number };
    private readonly initial = readPreferences(this.host);
    private readonly placement = signal<PuiChatPlacement>(this.initial.pinned ? 'sidebar' : 'flyout');
    private readonly width = signal(this.initial.width);
    readonly pinned = computed(() => this.placement() === 'sidebar');
    readonly sidebarWidth = this.width.asReadonly();
    readonly canFloat = viewport('(min-width: 48rem)');
    readonly canDock = viewport('(min-width: 64rem)');
    readonly page = computed(() => isChat(this.router.lastSuccessfulNavigation()?.finalUrl));
    // Expanding from a page keeps its route and outlet alive. /agent-chat is still a standalone destination.
    readonly maximized = computed(
        () => !this.page() && this.router.lastSuccessfulNavigation()?.finalUrl?.queryParamMap.get('chat') === 'full'
    );
    readonly compactPage = computed(() => this.page() && !this.canFloat());
    readonly returnUrl = computed(() => {
        const previous = this.router.lastSuccessfulNavigation()?.previousNavigation?.finalUrl;
        return previous && !isChat(previous) ? previous : this.router.parseUrl('/');
    });
    // Page navigation must never unpin a sidebar or reopen a deliberately minimized chat.
    private readonly expanded = linkedSignal<boolean, boolean>({
        source: this.page,
        computation: (page, previous) => (page && this.canFloat()) || (previous?.value ?? this.initial.open),
    });
    readonly mode = computed<PuiChatLayout>(() => {
        const expanded = this.expanded();
        if (this.page() || this.maximized()) return 'page';
        if (!this.canFloat() || !expanded) return 'minimized';
        return this.canDock() ? this.placement() : 'flyout';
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

    /** Read once when the chat opens. Navigation must not change a live conversation's model. */
    initialModel() {
        const url = this.router.lastSuccessfulNavigation()?.finalUrl;
        return isChat(url) && url?.queryParamMap.get('model') === 'lfm' ? 'lfm' : 'scripted';
    }

    attach(chat: PuiChatController, destroy: DestroyRef) {
        this.session.set({ chat, single: this.single() });
        destroy.onDestroy(() => this.session.set(undefined));
    }

    toggle() {
        if (!this.canFloat()) {
            void this.maximize();
        } else if (this.visible()) {
            this.minimize();
        } else {
            void this.show(this.placement());
        }
    }

    maximize() {
        this.readingPosition = { url: this.router.url, top: this.document.documentElement.scrollTop };
        return this.router.navigate([], {
            queryParams: { chat: 'full' },
            queryParamsHandling: 'merge',
            preserveFragment: true,
        });
    }

    restore() {
        const target = this.router.createUrlTree([], {
            queryParams: { chat: null },
            queryParamsHandling: 'merge',
            preserveFragment: true,
        });
        // A shared link may have no matching page in the browser's history.
        if (this.router.lastSuccessfulNavigation()?.previousNavigation?.finalUrl?.toString() === target.toString()) {
            this.location.back();
        } else {
            void this.router.navigateByUrl(target, { replaceUrl: true });
        }
    }

    restoreReadingPosition() {
        if (this.readingPosition?.url === this.router.url) {
            this.document.documentElement.scrollTop = this.readingPosition.top;
        }
        this.readingPosition = undefined;
    }

    async show(placement: PuiChatPlacement) {
        this.placement.set(placement);
        this.expanded.set(true);
        this.save();
        if (this.maximized()) this.restore();
        else if (this.page()) await this.router.navigateByUrl(this.returnUrl());
    }

    resize(width: number) {
        if (!Number.isFinite(width) || width === this.width()) return;
        this.width.set(width);
        this.save();
    }

    minimize() {
        this.expanded.set(false);
        this.save();
    }

    private save() {
        // Store only display preferences. The controller and any pending decisions stay in memory.
        try {
            this.host?.localStorage.setItem(
                preferenceKey,
                JSON.stringify({
                    pinned: this.pinned(),
                    minimized: !this.expanded(),
                    width: this.width(),
                })
            );
        } catch {
            // Browsing with storage blocked still supports every layout.
        }
    }
}

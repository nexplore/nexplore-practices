import { ChangeDetectionStrategy, Component, DestroyRef } from '@angular/core';
import { DeferBlockBehavior, TestBed } from '@angular/core/testing';
import { Location } from '@angular/common';
import { provideLocationMocks } from '@angular/common/testing';
import { beforeEach, expect, it, jest } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { MediaMatcher } from '@angular/cdk/layout';
import { NavigationEnd, provideRouter, Router, RouterOutlet } from '@angular/router';
import { PuiChatController, providePracticesTailwind } from '@nexplore/practices-ui-tailwind';
import { PuiFakeChatTools, PuiScriptedChatModel } from '@nexplore/practices-ui-tailwind/chat-testing';
import { filter, firstValueFrom } from 'rxjs';
import { Related } from '../guide/related';
import { ChatLayout } from './chat-layout';
import { ChatLauncher } from './chat-launcher';
import { ChatWorkspace } from './chat-workspace';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

// A live DOM field exposes remounts independently of model, worker and transport support.
jest.mock('./agent-chat', () => {
    @Component({
        selector: 'app-agent-chat',
        changeDetection: ChangeDetectionStrategy.OnPush,
        template: '<textarea aria-label="Draft"></textarea>',
    })
    class Conversation {}
    return { AgentChat: Conversation };
});

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ChatWorkspace, RouterOutlet],
    template: '<app-chat-workspace><router-outlet /></app-chat-workspace>',
})
class Shell {}

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ChatLauncher],
    template: '<app-chat-launcher /><input aria-label="Order note" />',
})
class OrderPage {}

beforeEach(() => localStorage.removeItem('guide-chat-layout'));

function setup(wide = true) {
    const floating = Object.assign(new EventTarget(), { matches: wide });
    const screen = Object.assign(new EventTarget(), { matches: wide });
    TestBed.configureTestingModule({
        deferBlockBehavior: DeferBlockBehavior.Playthrough,
        providers: [
            provideRouter([
                { path: '', pathMatch: 'full', component: ChatLauncher },
                { path: 'buttons', component: ChatLauncher },
                { path: 'orders', component: OrderPage },
                { path: 'portal-shell', component: ChatLauncher },
                { path: 'agent-chat', children: [] },
            ]),
            provideLocationMocks(),
            providePracticesTailwind(),
            {
                provide: MediaMatcher,
                useFactory: () => {
                    const media = new MediaMatcher();
                    return {
                        matchMedia: (query: string) =>
                            query === '(min-width: 64rem)'
                                ? screen
                                : query === '(min-width: 48rem)'
                                  ? floating
                                  : media.matchMedia(query),
                    };
                },
            },
        ],
    }).overrideComponent(Related, { set: { imports: [], template: '' } });
    const router = TestBed.inject(Router);
    router.setUpLocationChangeListener();
    const layout = TestBed.inject(ChatLayout);
    const resize = (matches: boolean, canFloat = matches) => {
        floating.matches = canFloat;
        floating.dispatchEvent(new Event('change'));
        screen.matches = matches;
        screen.dispatchEvent(new Event('change'));
    };
    return { layout, router, resize };
}

function nextNavigation(router: Router) {
    return firstValueFrom(router.events.pipe(filter((event) => event instanceof NavigationEnd)));
}

it('only preselects the local model for an explicit chat link', async () => {
    const { layout, router } = setup();
    await router.navigateByUrl('/orders?model=lfm');
    expect(layout.initialModel()).toBe('scripted');
    await router.navigateByUrl('/agent-chat?model=unknown');
    expect(layout.initialModel()).toBe('scripted');
    await router.navigateByUrl('/agent-chat?model=lfm&package=single');
    expect(layout.initialModel()).toBe('lfm');
    expect(layout.single()).toBe(true);
    expect(layout.started()).toBe(false);
});

it('keeps unsaved work and the current scroll position when expanding and returning to a pinned chat', async () => {
    const { layout, router } = setup();
    const url = '/orders?filter=ink#stock';
    await router.navigateByUrl(url);
    const shell = TestBed.createComponent(Shell);
    const host: HTMLElement = shell.nativeElement;
    await layout.show('sidebar');
    await shell.whenStable();
    const note = host.querySelector<HTMLInputElement>('[aria-label="Order note"]');
    const draft = host.querySelector<HTMLTextAreaElement>('textarea');
    const expand = host.querySelector<HTMLButtonElement>('[aria-label="Full page"]');
    if (!note || !draft || !expand) throw new Error('Expected the order and chat side by side');
    note.value = 'Hold for pickup';
    draft.value = 'How many are left?';
    note.focus();
    expand.focus();
    document.documentElement.scrollTop = 380;
    const opened = nextNavigation(router);
    expand.click();
    await opened;
    await shell.whenStable();
    expect(router.url).toBe('/orders?filter=ink&chat=full#stock');
    expect(layout.mode()).toBe('page');
    expect(note.isConnected).toBe(true);
    expect(note.closest('[hidden]')).not.toBeNull();
    expect(host.querySelector('[role="main"] textarea')).toBe(draft);
    expect(document.documentElement.scrollTop).toBe(0);
    const restored = nextNavigation(router);
    draft.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await restored;
    await shell.whenStable();
    expect(router.url).toBe(url);
    expect(layout.mode()).toBe('sidebar');
    expect(host.querySelector('input')).toBe(note);
    expect(note.value).toBe('Hold for pickup');
    expect(note.closest('[hidden]')).toBeNull();
    expect(host.querySelector('textarea')).toBe(draft);
    expect(draft.value).toBe('How many are left?');
    expect(document.activeElement).toBe(note);
    expect(document.documentElement.scrollTop).toBe(380);
    document.documentElement.scrollTop = 0;
});

it('keeps the current page on phones with both the back button and browser navigation', async () => {
    const { layout, router } = setup(false);
    await router.navigateByUrl('/orders');
    const shell = TestBed.createComponent(Shell);
    const host: HTMLElement = shell.nativeElement;
    await shell.whenStable();
    const note = host.querySelector<HTMLInputElement>('input');
    const launcher = host.querySelector<HTMLButtonElement>('#agent-chat-launcher');
    if (!note || !launcher) throw new Error('Missing order or launcher');
    note.value = 'Leave at reception';
    for (const browser of [false, true]) {
        const opening = nextNavigation(router);
        launcher.click();
        await opening;
        await shell.whenStable();
        expect(layout.mode()).toBe('page');
        const back = host.querySelector<HTMLButtonElement>('button.back');
        if (!back) throw new Error('Missing back button');
        expect(back.textContent).toContain('Back to page');
        const returning = nextNavigation(router);
        if (browser) TestBed.inject(Location).back();
        else back.click();
        await returning;
        await shell.whenStable();
        expect(router.url).toBe('/orders');
        expect(layout.mode()).toBe('minimized');
        expect(document.activeElement).toBe(launcher);
        expect(host.querySelector('input')).toBe(note);
        expect(note.value).toBe('Leave at reception');
    }
});

it('leaves a direct expanded link on its own route without backing out of the app', async () => {
    const { layout, router } = setup();
    await router.navigateByUrl('/orders?filter=blue&chat=full#stock');
    const back = jest.spyOn(TestBed.inject(Location), 'back');
    expect(layout.mode()).toBe('page');
    const returning = nextNavigation(router);
    layout.restore();
    await returning;
    expect(back).not.toHaveBeenCalled();
    expect(router.url).toBe('/orders?filter=blue#stock');
    expect(layout.mode()).toBe('minimized');
});

it('mounts the chat once on first use and keeps the same DOM when minimized or moving between pages', async () => {
    const { layout, router } = setup();
    await router.navigateByUrl('/buttons');
    const shell = TestBed.createComponent(Shell);
    const host: HTMLElement = shell.nativeElement;
    await shell.whenStable();
    expect(host.querySelector('app-agent-chat')).toBeNull();
    const button = host.querySelector<HTMLButtonElement>('#agent-chat-launcher');
    if (!button) throw new Error('The page should offer a chat launcher');
    button.click();
    await shell.whenStable();
    expect(document.activeElement).toBe(host.querySelector('#agent-conversation'));
    const field = host.querySelector<HTMLTextAreaElement>('app-agent-chat textarea');
    if (!field) throw new Error('Opening chat should mount the draft field');
    field.value = 'Keep this draft';
    expect(layout.mode()).toBe('flyout');
    layout.show('sidebar');
    await shell.whenStable();
    expect(host.querySelector('pui-pane-handle')).not.toBeNull();
    expect(host.querySelector('app-agent-chat textarea')).toBe(field);
    field.focus();
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(document.activeElement).toBe(button);
    expect(layout.mode()).toBe('sidebar');
    layout.show('flyout');
    await shell.whenStable();
    expect(host.querySelector('pui-pane-handle')).toBeNull();
    expect(host.querySelector('app-agent-chat textarea')).toBe(field);
    field.focus();
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await shell.whenStable();
    expect(document.activeElement).toBe(button);
    expect(layout.mode()).toBe('minimized');
    expect(host.querySelector<HTMLElement>('#agent-conversation')?.hidden).toBe(true);
    expect(field.isConnected).toBe(true);
    await router.navigateByUrl('/portal-shell');
    expect(button.isConnected).toBe(false);
    expect(field.isConnected).toBe(true);
    await router.navigateByUrl('/agent-chat');
    await shell.whenStable();
    expect(host.querySelector('[role="main"] textarea')).toBe(field);
    await router.navigateByUrl('/buttons');
    await shell.whenStable();
    expect(host.querySelector('[role="complementary"] textarea')).toBe(field);
    expect(field.value).toBe('Keep this draft');
    expect(host.querySelectorAll('app-agent-chat')).toHaveLength(1);
});

it('can move over the other side of a page and returns focus to a live page control without resetting the chat', async () => {
    const { layout, router } = setup();
    await router.navigateByUrl('/buttons');
    const shell = TestBed.createComponent(Shell);
    await shell.whenStable();
    const host: HTMLElement = shell.nativeElement;
    const launcher = host.querySelector<HTMLButtonElement>('#agent-chat-launcher');
    if (!launcher) throw new Error('Missing launcher');
    launcher.click();
    await shell.whenStable();
    const draft = host.querySelector<HTMLTextAreaElement>('textarea');
    const move = host.querySelector<HTMLButtonElement>('[aria-label="Move chat left"]');
    if (!draft || !move) throw new Error('Missing chat controls');
    draft.value = 'Keep this';
    move.click();
    await shell.whenStable();
    expect(host.querySelector('[slot=chat]')?.getAttribute('data-side')).toBe('start');
    expect(host.querySelector('textarea')).toBe(draft);
    expect(draft.value).toBe('Keep this');
    launcher.focus();
    draft.focus();
    draft.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await shell.whenStable();
    expect(layout.mode()).toBe('minimized');
    expect(document.activeElement).toBe(launcher);
});

it('keeps the dock available across routes, width changes and explicit minimization', async () => {
    const { layout, router, resize } = setup();
    await router.navigateByUrl('/buttons');
    expect(layout.mode()).toBe('minimized');
    layout.toggle();
    expect(layout.mode()).toBe('flyout');
    await router.navigateByUrl('/portal-shell');
    expect(layout.mode()).toBe('flyout');
    resize(false);
    expect(layout.mode()).toBe('minimized');
    resize(true);
    expect(layout.mode()).toBe('flyout');
    layout.minimize();
    await router.navigateByUrl('/');
    expect(layout.mode()).toBe('minimized');
    await router.navigateByUrl('/agent-chat');
    expect(layout.mode()).toBe('page');
    await router.navigateByUrl('/buttons');
    expect(layout.mode()).toBe('flyout');
});

it('keeps a pinned chat beside each page, adapts to the available width and returns to the original route', async () => {
    const { layout, router, resize } = setup();
    await router.navigateByUrl('/buttons?example=1#actions');
    layout.show('sidebar');
    layout.resize(34);
    expect(layout.mode()).toBe('sidebar');
    resize(false, true);
    expect(layout.mode()).toBe('flyout');
    resize(false);
    expect(layout.mode()).toBe('minimized');
    resize(true);
    expect(layout.mode()).toBe('sidebar');
    expect(layout.sidebarWidth()).toBe(34);
    await router.navigateByUrl('/agent-chat');
    expect(layout.mode()).toBe('page');
    await layout.show('flyout');
    expect(router.url).toBe('/buttons?example=1#actions');
    expect(layout.mode()).toBe('flyout');
    layout.show('sidebar');
    await router.navigateByUrl('/portal-shell');
    expect(layout.mode()).toBe('sidebar');
    layout.minimize();
    await router.navigateByUrl('/');
    expect(layout.mode()).toBe('minimized');
    layout.toggle();
    expect(layout.mode()).toBe('sidebar');
});

it('restores only an explicit pin and width until unpinned, with a fresh conversation', () => {
    const { layout } = setup();
    layout.toggle();
    expect(layout.mode()).toBe('flyout');
    layout.show('sidebar');
    layout.resize(32);
    expect(JSON.parse(localStorage.getItem('guide-chat-layout') ?? '{}')).toEqual({
        pinned: true,
        minimized: false,
        width: 32,
    });
    TestBed.resetTestingModule();
    const restored = setup().layout;
    expect(restored.mode()).toBe('sidebar');
    expect(restored.sidebarWidth()).toBe(32);
    expect(restored.started()).toBe(false);
    restored.minimize();
    TestBed.resetTestingModule();
    const hidden = setup().layout;
    expect(hidden.mode()).toBe('minimized');
    hidden.toggle();
    expect(hidden.mode()).toBe('sidebar');
    hidden.show('flyout');
    TestBed.resetTestingModule();
    expect(setup().layout.mode()).toBe('minimized');
});

it('remains usable when browser storage is malformed or unavailable', () => {
    localStorage.setItem('guide-chat-layout', 'not a preference');
    expect(setup().layout.mode()).toBe('minimized');
    TestBed.resetTestingModule();
    const blocked = () => {
        throw new DOMException('Storage blocked', 'SecurityError');
    };
    const read = jest.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
    const write = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
    try {
        const { layout } = setup();
        layout.show('sidebar');
        layout.resize(38);
        layout.minimize();
        layout.toggle();
        expect(layout.mode()).toBe('sidebar');
        expect(layout.sidebarWidth()).toBe(38);
    } finally {
        read.mockRestore();
        write.mockRestore();
    }
});

it('returns to the same page on a phone and keeps the active package for the lifetime of the chat', async () => {
    const { layout, router } = setup(false);
    const back = '/buttons?example=1#actions';
    await router.navigateByUrl(back);
    await router.navigateByUrl('/agent-chat?package=single');
    expect(layout.mode()).toBe('page');
    expect(layout.returnUrl().toString()).toBe(back);
    expect(layout.compactPage()).toBe(true);
    const model = new PuiScriptedChatModel(() => [{ type: 'text', text: 'Ready' }]);
    const chat = new PuiChatController({ model });
    layout.attach(chat, TestBed.inject(DestroyRef));
    await chat.send('Hello');
    await router.navigateByUrl(layout.returnUrl());
    expect(layout.mode()).toBe('minimized');
    expect(layout.compactPage()).toBe(false);
    expect(layout.single()).toBe(true);
    const launcher = TestBed.createComponent(ChatLauncher);
    await launcher.whenStable();
    const button: HTMLButtonElement = launcher.nativeElement.querySelector('button');
    expect(button.getAttribute('aria-label')).toBe('Resume agent chat');
    expect(button.hasAttribute('aria-expanded')).toBe(false);
    button.click();
    await launcher.whenStable();
    expect(router.url).toBe('/buttons?example=1&chat=full#actions');
    expect(layout.single()).toBe(true);
    expect(layout.mode()).toBe('page');
    expect(model.requests).toHaveLength(1);
});

it('shows an outstanding decision on the launcher and never answers or replays it during navigation', async () => {
    const { layout, router } = setup();
    await router.navigateByUrl('/agent-chat');
    expect(layout.mode()).toBe('page');
    expect(layout.returnUrl().toString()).toBe('/');
    const tools = new PuiFakeChatTools([
        {
            name: 'pin',
            description: 'Pin a product',
            inputSchema: { type: 'object' },
            execute: async () => ({ data: 'Pinned' }),
        },
    ]);
    const model = new PuiScriptedChatModel((_, step) =>
        step ? [{ type: 'text', text: 'Ready' }] : [{ type: 'tool-call', name: 'pin', input: {}, callId: 'pin-1' }]
    );
    const chat = new PuiChatController({ model, sources: [tools] });
    layout.attach(chat, TestBed.inject(DestroyRef));
    const turn = chat.send('Pin Notebook');
    await router.navigateByUrl('/buttons');
    const [decision] = chat.pendingApprovals();
    expect(layout.status()).toBe('approval');
    layout.minimize();
    await router.navigateByUrl('/portal-shell');
    const launcher = TestBed.createComponent(ChatLauncher);
    await launcher.whenStable();
    const button: HTMLButtonElement = launcher.nativeElement.querySelector('button');
    expect(button.getAttribute('aria-label')).toContain('approval needed');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    button.click();
    await launcher.whenStable();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(chat.pendingApprovals()[0]).toBe(decision);
    expect(tools.calls).toHaveLength(0);
    chat.respond({ id: decision.id, approved: true });
    await turn;
    await router.navigateByUrl('/agent-chat');
    expect(layout.status()).toBe('idle');
    expect(tools.calls).toHaveLength(1);
    expect(chat.messages()).toHaveLength(2);
});

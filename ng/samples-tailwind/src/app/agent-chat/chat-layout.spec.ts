import { ChangeDetectionStrategy, Component, DestroyRef } from '@angular/core';
import { DeferBlockBehavior, TestBed } from '@angular/core/testing';
import { expect, it, jest } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { MediaMatcher } from '@angular/cdk/layout';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { PuiChatController, providePracticesTailwind } from '@nexplore/practices-ui-tailwind';
import { PuiFakeChatTools, PuiScriptedChatModel } from '@nexplore/practices-ui-tailwind/chat-testing';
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

function setup(wide = true) {
    const screen = Object.assign(new EventTarget(), { matches: wide });
    TestBed.configureTestingModule({
        deferBlockBehavior: DeferBlockBehavior.Playthrough,
        providers: [
            provideRouter([
                { path: '', pathMatch: 'full', component: ChatLauncher },
                { path: 'buttons', component: ChatLauncher },
                { path: 'portal-shell', component: ChatLauncher },
                { path: 'agent-chat', children: [] },
            ]),
            providePracticesTailwind(),
            {
                provide: MediaMatcher,
                useFactory: () => {
                    const media = new MediaMatcher();
                    return {
                        matchMedia: (query: string) =>
                            query === '(min-width: 64rem)' ? screen : media.matchMedia(query),
                    };
                },
            },
        ],
    }).overrideComponent(Related, { set: { imports: [], template: '' } });
    const router = TestBed.inject(Router);
    const layout = TestBed.inject(ChatLayout);
    const resize = (matches: boolean) => {
        screen.matches = matches;
        screen.dispatchEvent(new Event('change'));
    };
    return { layout, router, resize };
}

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

it('keeps the dock available across routes, width changes and explicit minimization', async () => {
    const { layout, router, resize } = setup();
    await router.navigateByUrl('/buttons');
    expect(layout.mode()).toBe('minimized');
    layout.toggle();
    expect(layout.mode()).toBe('panel');
    await router.navigateByUrl('/portal-shell');
    expect(layout.mode()).toBe('panel');
    resize(false);
    expect(layout.mode()).toBe('minimized');
    resize(true);
    expect(layout.mode()).toBe('panel');
    layout.minimize();
    await router.navigateByUrl('/');
    expect(layout.mode()).toBe('minimized');
    await router.navigateByUrl('/agent-chat');
    expect(layout.mode()).toBe('page');
    await router.navigateByUrl('/buttons');
    expect(layout.mode()).toBe('panel');
});

it('returns to the same page on a phone and keeps the active package for the lifetime of the chat', async () => {
    const { layout, router } = setup(false);
    const back = '/buttons?example=1#actions';
    await router.navigateByUrl(back);
    await router.navigateByUrl('/agent-chat?package=single');
    expect(layout.mode()).toBe('page');
    expect(layout.returnUrl().toString()).toBe(back);
    const model = new PuiScriptedChatModel(() => [{ type: 'text', text: 'Ready' }]);
    const chat = new PuiChatController({ model });
    layout.attach(chat, TestBed.inject(DestroyRef));
    await chat.send('Hello');
    await router.navigateByUrl(layout.returnUrl());
    expect(layout.mode()).toBe('minimized');
    expect(layout.packageQuery()).toEqual({ package: 'single' });
    const launcher = TestBed.createComponent(ChatLauncher);
    await launcher.whenStable();
    const button: HTMLButtonElement = launcher.nativeElement.querySelector('button');
    expect(button.getAttribute('aria-label')).toBe('Resume agent chat');
    expect(button.hasAttribute('aria-expanded')).toBe(false);
    button.click();
    await launcher.whenStable();
    expect(router.url).toBe('/agent-chat?package=single');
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

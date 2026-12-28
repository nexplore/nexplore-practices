import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { chatPaneSizes, PuiChatLayout, PuiChatLayoutDirective, PuiChatWorkspaceComponent } from './workspace';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiChatWorkspaceComponent],
    template: `
        <pui-chat-workspace [mode]="mode()" [(sidebarWidth)]="width">
            <main><button type="button" (click)="count.set(count() + 1)">Add</button>{{ count() }}</main>
            <aside slot="chat"><textarea aria-label="Draft"></textarea></aside>
        </pui-chat-workspace>
    `,
})
class Workspace {
    readonly mode = signal<PuiChatLayout>('flyout');
    readonly width = signal(30);
    readonly count = signal(0);
}

it('keeps both interactive regions mounted when the chat floats, pins, expands and minimizes', async () => {
    const fixture = TestBed.createComponent(Workspace);
    await fixture.whenStable();
    const host: HTMLElement = fixture.nativeElement;
    const main = host.querySelector('main');
    const chat = host.querySelector('textarea');
    if (!main || !chat) throw new Error('Expected both slots');
    chat.value = 'Unsent';
    for (const mode of ['flyout', 'sidebar', 'page', 'minimized', 'flyout'] as const) {
        fixture.componentInstance.mode.set(mode);
        await fixture.whenStable();
        expect(host.querySelector('pui-chat-workspace')?.getAttribute('data-layout')).toBe(mode);
        expect(host.querySelector('pui-pane-handle') !== null).toBe(mode === 'sidebar');
        expect(host.querySelector('main')).toBe(main);
        expect(host.querySelector('aside textarea')).toBe(chat);
        expect(chat.value).toBe('Unsent');
        expect(main.closest('[inert], dialog')).toBeNull();
        main.querySelector('button')?.click();
    }
    expect(fixture.componentInstance.count()).toBe(5);
});

it('uses the existing keyboard separator and preserves the preferred width outside sidebar mode', async () => {
    const fixture = TestBed.createComponent(Workspace);
    const app = fixture.componentInstance;
    app.mode.set('sidebar');
    await fixture.whenStable();
    const layout = fixture.debugElement
        .query(By.directive(PuiChatLayoutDirective))
        .injector.get(PuiChatLayoutDirective);
    const host: HTMLElement = fixture.nativeElement;
    const handle = host.querySelector('[role=separator]');
    if (!handle) throw new Error('Missing separator');
    expect(handle.getAttribute('aria-description')).toContain('arrow keys');
    const key = async (key: string) => {
        handle.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
        await fixture.whenStable();
    };
    await key('ArrowLeft');
    expect(app.width()).toBeGreaterThan(30);
    await key('End');
    expect(app.width()).toBeCloseTo(22);
    await key('Enter');
    expect(app.width()).toBeCloseTo(28);
    app.mode.set('flyout');
    await fixture.whenStable();
    layout.resize(0);
    expect(app.width()).toBeCloseTo(28);
});

it('temporarily floats a pinned chat inside a small container and restores it in place', async () => {
    const saved = globalThis.ResizeObserver;
    let resize: (width: number) => void = () => {
        throw new Error('No size observer');
    };
    Object.assign(globalThis, {
        ResizeObserver: class {
            constructor(private readonly report: (sizes: { contentRect: { width: number } }[]) => void) {}
            observe() {
                resize = (width) => this.report([{ contentRect: { width } }]);
            }
            disconnect() {}
        },
    });
    try {
        const fixture = TestBed.createComponent(Workspace);
        fixture.componentInstance.mode.set('sidebar');
        await fixture.whenStable();
        const workspace = fixture.debugElement
            .query(By.directive(PuiChatWorkspaceComponent))
            .injector.get(PuiChatWorkspaceComponent);
        const host: HTMLElement = fixture.nativeElement;
        const draft = host.querySelector('textarea');
        resize(540);
        await fixture.whenStable();
        expect(workspace.canPin()).toBe(false);
        expect(workspace.displayMode()).toBe('flyout');
        expect(fixture.componentInstance.mode()).toBe('sidebar');
        expect(host.querySelector('pui-pane-handle')).toBeNull();
        resize(1366);
        await fixture.whenStable();
        expect(workspace.canPin()).toBe(true);
        expect(workspace.displayMode()).toBe('sidebar');
        expect(host.querySelector('pui-pane-handle')).not.toBeNull();
        expect(host.querySelector('textarea')).toBe(draft);
        expect(fixture.componentInstance.width()).toBe(30);
    } finally {
        Object.assign(globalThis, { ResizeObserver: saved });
    }
});

it('never squeezes the work area below 55% or loses a preferred width when the window shrinks', () => {
    const sizes = chatPaneSizes(64, 40);
    expect(sizes.ratio).toBeCloseTo(0.55);
    const wide = chatPaneSizes(100, 40);
    expect(wide.available * (1 - wide.ratio)).toBeCloseTo(40);
    expect(wide.available * (1 - wide.minimum)).toBeCloseTo(42);
    expect(wide.available * (1 - wide.maximum)).toBeCloseTo(22);
    expect(chatPaneSizes(70, Number.NaN).ratio).toBe(chatPaneSizes(70, 28).ratio);
});

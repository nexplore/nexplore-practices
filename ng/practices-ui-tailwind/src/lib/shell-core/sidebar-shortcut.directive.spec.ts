import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { PuiShellResponsiveDirective, PuiSidebarShortcutDirective, ShellCore } from './shell-core';

setupZonelessTestEnv();

@Component({
    hostDirectives: [PuiShellResponsiveDirective, PuiSidebarShortcutDirective],
    template: '<input /><button type="button">{{ label }}</button>',
})
class SidebarHost {
    readonly label = 'Menu';
}

it('only toggles the sidebar for unhandled shortcuts outside editors', async () => {
    const fixture = TestBed.createComponent(SidebarHost);
    await fixture.whenStable();
    const shell = fixture.debugElement.injector.get(ShellCore);
    const shortcut = (selector: string, options: KeyboardEventInit = {}) => {
        const event = new KeyboardEvent('keydown', {
            key: 'b',
            ctrlKey: true,
            bubbles: true,
            cancelable: true,
            ...options,
        });
        fixture.nativeElement.querySelector(selector).dispatchEvent(event);
        return event.defaultPrevented;
    };
    expect(shortcut('input')).toBe(false);
    expect(shortcut('button', { repeat: true })).toBe(false);
    expect(shortcut('button', { shiftKey: true })).toBe(false);
    expect(shell.open('start')).toBe(true);
    expect(shortcut('button')).toBe(true);
    expect(shell.open('start')).toBe(false);
});

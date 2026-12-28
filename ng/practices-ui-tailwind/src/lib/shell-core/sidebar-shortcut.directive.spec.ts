import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import {
    PuiShellResponsiveDirective,
    PuiShellToggleDirective,
    PuiSidebarShortcutDirective,
    ShellCore,
} from './shell-core';

setupZonelessTestEnv();

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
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

it('restores focus to the toggle even when a child of the button was clicked', () => {
    @Component({
        changeDetection: ChangeDetectionStrategy.OnPush,
        imports: [PuiShellToggleDirective],
        providers: [ShellCore],
        template: '<button type="button" puiShellToggle="start"><span>{{ label }}</span></button>',
    })
    class ToggleHost {
        readonly label = 'Menu';
    }
    const fixture = TestBed.createComponent(ToggleHost);
    const core = fixture.debugElement.injector.get(ShellCore);
    core.resize('compact');
    fixture.detectChanges();
    fixture.nativeElement.querySelector('span').click();
    expect(core.open('start')).toBe(true);
    core.collapse('start');
    expect(document.activeElement).toBe(fixture.nativeElement.querySelector('button'));
});

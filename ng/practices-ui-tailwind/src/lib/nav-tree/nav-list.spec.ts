import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { PuiNavGroupComponent, PuiNavListDirective } from './nav-list';
import { injectLabel } from '../labels/labels';

setupZonelessTestEnv();

@Component({
    imports: [PuiNavGroupComponent, PuiNavListDirective],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<nav puiNavList [attr.aria-label]="label('Guide')">
        <pui-nav-group [open]="true">
            <span puiNavHeading>{{ label('Collections') }}</span>
            <pui-nav-group>
                <span puiNavHeading>{{ label('Data') }}</span>
                <div puiNavRow>
                    <button puiNavItem disabled>{{ label('Disabled') }}</button>
                    <a puiNavItem href="/tables">{{ label('Grid table') }}</a>
                    <button (click)="saved = true">{{ label('Practices.Blocks_save') }}</button>
                </div>
            </pui-nav-group>
        </pui-nav-group>
        <input [attr.aria-label]="label('Search')" />
        <button puiNavItem>{{ label('Workspace') }}</button>
    </nav>`,
})
class HostComponent {
    readonly label = injectLabel();
    saved = false;
}

function press(target: HTMLElement, key: string) {
    return target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
}

it('enters nested groups, skips unavailable entries and returns to the parent', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const [root, data] = host.querySelectorAll('summary');
    const [link] = host.querySelectorAll('a');
    expect(root.querySelector('pui-icon')?.getAttribute('data-icon')).toBe('chevron-down');
    expect(data.querySelector('pui-icon')?.getAttribute('data-icon')).toBe('chevron-right');
    press(root, 'ArrowRight');
    expect(document.activeElement).toBe(data);
    press(data, 'ArrowDown');
    expect(document.activeElement?.textContent).toBe('Workspace');
    press(data, 'ArrowRight');
    data.closest('details')?.dispatchEvent(new Event('toggle'));
    fixture.detectChanges();
    expect(data.querySelector('pui-icon')?.getAttribute('data-icon')).toBe('chevron-down');
    press(data, 'ArrowRight');
    expect(document.activeElement).toBe(link);
    press(link, 'ArrowLeft');
    expect(document.activeElement).toBe(data);
    press(data, 'ArrowLeft');
    expect(data.closest('details')?.open).toBe(false);
    press(data, 'ArrowLeft');
    expect(document.activeElement).toBe(root);
});

it('leaves input keys and sibling actions alone', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const [action] = host.querySelectorAll<HTMLButtonElement>('button:not([puiNavItem])');
    expect(press(host.querySelectorAll('input')[0], 'Home')).toBe(true);
    expect(press(action, 'ArrowLeft')).toBe(true);
    action.click();
    expect(fixture.componentInstance.saved).toBe(true);
});

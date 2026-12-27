import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { expect, it, jest } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { injectLabel } from '../labels/labels';
import { PuiNavExpansionPanelComponent } from '../nav-expansion-panel/nav-expansion-panel.component';
import { PuiNavLinkDirective } from '../nav-link/nav-link';
import { NavigationCore } from '../navigation-core/navigation-core';
import { PuiShellToggleDirective, ShellCore } from './shell-core';

setupZonelessTestEnv();

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiShellToggleDirective, PuiNavLinkDirective],
    providers: [ShellCore],
    template: `
        <button type="button" puiShellToggle="start">
            <span>{{ label('Practices.Blocks_menu') }}</span>
        </button>
        <a [puiNavLink]="entry" [core]="nav">{{ label(entry.label) }}</a>
    `,
})
class Menu {
    readonly label = injectLabel();
    readonly select = jest.fn<() => void>();
    readonly entry = { id: 'inventory', label: 'Practices.Blocks_commands', action: this.select };
    readonly nav = new NavigationCore([this.entry]);
}

it('restores focus to the button after opening from its child and activating a link with Space', () => {
    const fixture = TestBed.createComponent(Menu);
    fixture.detectChanges();
    const shell = fixture.debugElement.injector.get(ShellCore);
    shell.resize('compact');
    const host: HTMLElement = fixture.nativeElement;
    host.querySelector('span')?.click();
    expect(shell.drawer()).toBe('start');
    const link = host.querySelector('a');
    link?.dispatchEvent(new MouseEvent('click', { ctrlKey: true, cancelable: true }));
    expect(fixture.componentInstance.select).not.toHaveBeenCalled();
    link?.focus();
    link?.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', cancelable: true, bubbles: true }));
    expect(fixture.componentInstance.select).toHaveBeenCalledTimes(1);
    expect(shell.drawer()).toBeNull();
    expect(document.activeElement).toBe(host.querySelector('button'));
});

it('activates an expansion heading on Enter and Space as well as clicks', () => {
    const fixture = TestBed.createComponent(PuiNavExpansionPanelComponent);
    fixture.componentRef.setInput('navigationHeadings', ['First', 'Second']);
    const chosen: number[] = [];
    fixture.componentInstance.headingClicked.subscribe((index) => chosen.push(index));
    fixture.detectChanges();
    const headings: NodeListOf<HTMLAnchorElement> = fixture.nativeElement.querySelectorAll('nav a');
    headings[0].click();
    headings[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));
    headings[0].dispatchEvent(new KeyboardEvent('keydown', { key: ' ', cancelable: true }));
    expect(chosen).toEqual([0, 1, 0]);
});

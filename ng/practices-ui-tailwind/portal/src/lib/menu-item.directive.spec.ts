import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterLink } from '@angular/router';
import { expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { PuiHeaderMainMenuItemDirective } from './header/header-main-menu-item.directive';

setupZonelessTestEnv();

@Component({
    imports: [RouterLink, PuiHeaderMainMenuItemDirective],
    template: `<ul>
        <li>
            @if (visible()) {
                <a puiHeaderMainMenuItem [routerLink]="destination()" [isActive]="override()">Details</a>
            }
        </li>
    </ul>`,
})
class MenuHost {
    readonly visible = signal(true);
    readonly destination = signal('/details');
    readonly override = signal<boolean | null>(null);
}

it('tracks link changes and explicit overrides without moving or removing caller-owned markup', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: 'details', component: MenuHost }])] });
    const fixture = TestBed.createComponent(MenuHost);
    await fixture.whenStable();
    const listItem = fixture.nativeElement.querySelector('li') as HTMLElement;
    const link = listItem.querySelector('a')!;
    await TestBed.inject(Router).navigateByUrl('/details');
    await fixture.whenStable();
    expect(link.getAttribute('aria-current')).toBe('page');
    fixture.componentInstance.destination.set('/other');
    await fixture.whenStable();
    expect(link.hasAttribute('aria-current')).toBe(false);
    fixture.componentInstance.override.set(true);
    await fixture.whenStable();
    expect(link.getAttribute('aria-current')).toBe('page');
    fixture.componentInstance.visible.set(false);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('li')).toBe(listItem);
    expect(listItem.children).toHaveLength(0);
});

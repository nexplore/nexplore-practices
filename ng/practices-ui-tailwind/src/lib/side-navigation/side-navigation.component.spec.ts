import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { APP_BASE_HREF } from '@angular/common';
import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, Routes, provideRouter } from '@angular/router';
import { beforeAll, describe, expect, it, jest } from '@jest/globals';
import { TitleService } from '@nexplore/practices-ui';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { PuiShellService } from '../shell/shell.service';
import { PuiSideNavigationComponent } from './side-navigation.component';

setupZonelessTestEnv();

@Component({ template: '' })
class PageComponent {}

const routes: Routes = [
    { path: '', title: 'Home', component: PageComponent },
    {
        path: 'a',
        title: 'Section A',
        children: [
            { path: '', title: 'Overview A', component: PageComponent },
            { path: 'a1', title: 'Page A1', component: PageComponent },
            {
                path: 'sub',
                title: 'Sub',
                children: [
                    { path: 'x', title: 'Page X', component: PageComponent },
                    { path: 'y', title: 'Page Y', component: PageComponent },
                ],
            },
        ],
    },
    { path: 'b', title: 'Page B', component: PageComponent },
];

@Component({
    imports: [PuiSideNavigationComponent],
    template: `<pui-side-navigation [useRouterConfig]="true" [(open)]="open" [noOverlay]="noOverlay()" />`,
})
class HostComponent {
    readonly open = signal(false);
    readonly noOverlay = signal(true);
}

async function render(providers: unknown[] = []) {
    TestBed.configureTestingModule({
        providers: [
            provideZonelessChangeDetection(),
            provideRouter(routes),
            provideTranslateService(),
            { provide: APP_BASE_HREF, useValue: '/' },
            ...(providers as []),
        ],
    });
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/');
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    return { fixture, router };
}

function panes(fixture: ComponentFixture<unknown>): HTMLElement[] {
    return Array.from(fixture.nativeElement.querySelectorAll('pui-side-navigation-pane'));
}

function items(pane: HTMLElement): HTMLElement[] {
    return Array.from(pane.querySelectorAll('pui-side-navigation-item'));
}

function itemTexts(pane: HTMLElement) {
    return items(pane).map((item) => item.textContent?.trim());
}

function findItem(fixture: ComponentFixture<unknown>, text: string): HTMLElement {
    const item = panes(fixture)
        .flatMap(items)
        .find((i) => i.textContent?.trim() === text);
    if (!item) {
        throw new Error(`Item ${text} not found`);
    }
    return item.querySelector<HTMLElement>('[data-nav-btn]')!;
}

describe('PuiSideNavigationComponent', () => {
    beforeAll(() => {
        // Not implemented by jsdom
        Element.prototype.scrollIntoView = jest.fn();
    });

    it('renders nothing while closed and the route titles without TitleService', async () => {
        const { fixture } = await render();
        expect(panes(fixture)).toHaveLength(0);

        fixture.componentInstance.open.set(true);
        await fixture.whenStable();

        expect(panes(fixture)).toHaveLength(1);
        expect(itemTexts(panes(fixture)[0])).toEqual(['Home', 'Section A', 'Page B']);
    });

    it('displays the localized titles of the TitleService', async () => {
        const { fixture } = await render([
            {
                provide: TitleService,
                useValue: { getLocalizedTitleForRoute$: (r: { title: string }) => of(`T ${r.title}`) },
            },
        ]);
        fixture.componentInstance.open.set(true);
        await fixture.whenStable();

        expect(itemTexts(panes(fixture)[0])).toEqual(['T Home', 'T Section A', 'T Page B']);
    });

    it('expands a pane on click and collapses it on back', async () => {
        const { fixture } = await render();
        fixture.componentInstance.open.set(true);
        await fixture.whenStable();

        findItem(fixture, 'Section A').click();
        await fixture.whenStable();

        expect(panes(fixture)).toHaveLength(2);
        expect(itemTexts(panes(fixture)[1])).toEqual(['Overview A', 'Page A1', 'Sub']);
        expect(findItem(fixture, 'Section A').getAttribute('aria-expanded')).toBe('true');

        findItem(fixture, 'Sub').click();
        await fixture.whenStable();
        expect(panes(fixture)).toHaveLength(3);
        expect(itemTexts(panes(fixture)[2])).toEqual(['Page X', 'Page Y']);

        const backButton = panes(fixture)[2].querySelector<HTMLButtonElement>('button.absolute.left-10')!;
        backButton.click();
        await fixture.whenStable();
        expect(panes(fixture)).toHaveLength(2);

        panes(fixture)[1].querySelector<HTMLButtonElement>('button.absolute.left-10')!.click();
        await fixture.whenStable();
        expect(panes(fixture)).toHaveLength(1);
        expect(findItem(fixture, 'Section A').getAttribute('aria-expanded')).toBe('false');
    });

    it('expands the path to the current route and marks the active item', async () => {
        const { fixture, router } = await render();
        await router.navigateByUrl('/a/a1');
        fixture.componentInstance.open.set(true);
        await fixture.whenStable();

        expect(panes(fixture)).toHaveLength(2);
        expect(findItem(fixture, 'Page A1').getAttribute('aria-current')).toBe('page');
        expect(findItem(fixture, 'Overview A').getAttribute('aria-current')).toBeNull();

        await router.navigateByUrl('/b');
        await fixture.whenStable();

        expect(panes(fixture)).toHaveLength(1);
        expect(findItem(fixture, 'Page B').getAttribute('aria-current')).toBe('page');
    });

    it('closes when a link item is clicked', async () => {
        const { fixture } = await render();
        fixture.componentInstance.open.set(true);
        await fixture.whenStable();

        findItem(fixture, 'Page B').click();
        await fixture.whenStable();

        expect(fixture.componentInstance.open()).toBe(false);
        expect(panes(fixture)).toHaveLength(0);
    });

    it('opens the current route on openRouteInSideMenu', async () => {
        const { fixture, router } = await render();
        await router.navigateByUrl('/a/sub/x');
        await fixture.whenStable();

        TestBed.inject(PuiShellService).openRouteInSideMenu({ routePath: [] });
        await fixture.whenStable();

        expect(fixture.componentInstance.open()).toBe(true);
        expect(panes(fixture)).toHaveLength(3);
        expect(findItem(fixture, 'Page X').getAttribute('aria-current')).toBe('page');
    });

    it('opens the requested route on openRouteInSideMenu', async () => {
        const { fixture, router } = await render();
        await router.navigateByUrl('/b');
        await fixture.whenStable();

        TestBed.inject(PuiShellService).openRouteInSideMenu('/a');
        await fixture.whenStable();

        expect(fixture.componentInstance.open()).toBe(true);
        expect(panes(fixture)).toHaveLength(2);
        expect(itemTexts(panes(fixture)[1])).toEqual(['Overview A', 'Page A1', 'Sub']);
    });

    it('stops handling openRouteInSideMenu when destroyed', async () => {
        const { fixture } = await render();
        fixture.destroy();

        expect(() => TestBed.inject(PuiShellService).openRouteInSideMenu({ routePath: [] })).not.toThrow();
        expect(fixture.componentInstance.open()).toBe(false);
    });

    it('locks the page scroll while opened as overlay', async () => {
        const { fixture } = await render();
        fixture.componentInstance.noOverlay.set(false);
        fixture.componentInstance.open.set(true);
        await fixture.whenStable();
        expect(document.body.style.overflow).toBe('hidden');

        fixture.componentInstance.open.set(false);
        await fixture.whenStable();
        expect(document.body.style.overflow).toBe('');
    });
});

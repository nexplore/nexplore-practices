import '@angular/compiler';
import { Component, signal, Type, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { provideRouter, Router, RouterLink, RouterOutlet } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';

import { PuibeFooterMenuItemDirective } from './footer/footer-menu-item.directive';
import { PuibeHeaderMainMenuItemDirective } from './header/header-main-menu-item.directive';
import { PuibeHeaderServiceMenuItemDirective } from './header/header-service-menu-item.directive';

const activeClassName = 'after:border-red';

@Component({ template: '' })
class EmptyComponent {}

const directives: { name: string; selector: string; directive: Type<unknown> }[] = [
    {
        name: 'PuibeHeaderMainMenuItemDirective',
        selector: 'puibeHeaderMainMenuItem',
        directive: PuibeHeaderMainMenuItemDirective,
    },
    {
        name: 'PuibeHeaderServiceMenuItemDirective',
        selector: 'puibeHeaderServiceMenuItem',
        directive: PuibeHeaderServiceMenuItemDirective,
    },
    { name: 'PuibeFooterMenuItemDirective', selector: 'puibeFooterMenuItem', directive: PuibeFooterMenuItemDirective },
];

describe.each(directives)('$name active state', ({ selector, directive }) => {
    beforeAll(() => {
        TestBed.resetTestEnvironment();
        TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting(), {
            errorOnUnknownElements: true,
            errorOnUnknownProperties: true,
        });
    });

    let fixture: ComponentFixture<{ link: WritableSignal<string | null> }>;

    async function renderAt(url: string, attributes: string, { withRouterLink = true } = {}) {
        @Component({
            imports: withRouterLink ? [directive, RouterLink] : [directive],
            template: `<div><button type="button" ${selector} ${attributes}>Item</button></div>`,
        })
        class HostComponent {
            public readonly id = 'probe';
            public readonly link = signal<string | null>(null);
        }

        TestBed.configureTestingModule({
            providers: [
                provideTranslateService(),
                provideRouter([
                    { path: 'probe', component: EmptyComponent },
                    { path: 'other', component: EmptyComponent },
                ]),
            ],
        });

        fixture = TestBed.createComponent(HostComponent);
        await TestBed.inject(Router).navigateByUrl(url);
        fixture.detectChanges();
        await fixture.whenStable();

        return fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    }

    /** Updates the bound link; the active state must be updated synchronously within change detection. */
    function setLink(link: string | null) {
        fixture.componentInstance.link.set(link);
        fixture.detectChanges();
    }

    /** Renders the item inside the component of the `admin` route, so relative links resolve against `/admin`. */
    async function renderNestedAt(url: string, attributes: string, { withRouterLink = true } = {}) {
        @Component({
            imports: withRouterLink ? [directive, RouterLink, RouterOutlet] : [directive, RouterOutlet],
            template: `<div><button type="button" ${selector} ${attributes}>Item</button></div>
                <router-outlet />`,
        })
        class AdminComponent {}

        TestBed.configureTestingModule({
            providers: [
                provideTranslateService(),
                provideRouter([
                    {
                        path: 'admin',
                        component: AdminComponent,
                        children: [
                            { path: '', component: EmptyComponent },
                            { path: 'users', component: EmptyComponent },
                        ],
                    },
                    { path: 'users', component: EmptyComponent },
                ]),
            ],
        });

        const harness = await RouterTestingHarness.create(url);
        await harness.fixture.whenStable();

        return harness.routeNativeElement.querySelector('button') as HTMLButtonElement;
    }

    it('is active when the routerLink attribute matches the current route', async () => {
        const button = await renderAt('/probe', 'routerLink="probe"');

        expect(button.classList).toContain(activeClassName);
    });

    it('is not active when the routerLink attribute does not match the current route', async () => {
        const button = await renderAt('/other', 'routerLink="probe"');

        expect(button.classList).not.toContain(activeClassName);
    });

    it('is active when the routerLink is bound to a commands array', async () => {
        const button = await renderAt('/probe', `[routerLink]="['/', id]"`);

        expect(button.classList).toContain(activeClassName);
    });

    it('is not active when the routerLink commands array does not match the current route', async () => {
        const button = await renderAt('/other', `[routerLink]="['/', id]"`);

        expect(button.classList).not.toContain(activeClassName);
    });

    it.each([`[routerLink]="['users']"`, 'routerLink="users"'])(
        'resolves the relative link %s against the route of the item',
        async (attributes) => {
            const button = await renderNestedAt('/admin/users', attributes);

            expect(button.classList).toContain(activeClassName);
        }
    );

    it('is not active when the relative link points to a different route', async () => {
        const button = await renderNestedAt('/admin/users', `[routerLink]="['../users']"`);

        expect(button.classList).not.toContain(activeClassName);
    });

    it.each([
        ['navLink=""', false],
        ['routerLink=""', false],
        ['routerLink=""', true],
        [`[routerLink]="[]"`, false],
        [`[routerLink]="[]"`, true],
    ])('treats the empty link %s as no link (RouterLink imported: %s)', async (attributes, withRouterLink) => {
        const button = await renderNestedAt('/admin', attributes, { withRouterLink });

        expect(button.classList).not.toContain(activeClassName);
    });

    it('falls back to the routerLink of RouterLink when the navLink is empty', async () => {
        const button = await renderNestedAt('/admin/users', 'routerLink="users" navLink=""');

        expect(button.classList).toContain(activeClassName);
    });

    it('updates the active state when only the query params of RouterLink change', async () => {
        const button = await renderAt(
            '/probe?tab=a',
            `routerLink="probe" [queryParams]="{ tab: link() }" [routerLinkActiveOptions]="{ exact: true }"`
        );
        expect(button.classList).not.toContain(activeClassName);

        setLink('a');
        expect(button.classList).toContain(activeClassName);

        setLink('b');
        expect(button.classList).not.toContain(activeClassName);
    });

    it('parses a navLink as absolute URL, as before', async () => {
        const button = await renderNestedAt('/admin/users', 'navLink="admin/users"');

        expect(button.classList).toContain(activeClassName);
    });

    it('supports query params in a navLink', async () => {
        const button = await renderAt(
            '/probe?tab=a',
            `navLink="/probe?tab=a" [navLinkActiveOptions]="{ exact: true }"`
        );

        expect(button.classList).toContain(activeClassName);
    });

    it('prefers the navLink over the routerLink', async () => {
        const button = await renderAt('/probe', 'routerLink="other" navLink="probe"');

        expect(button.classList).toContain(activeClassName);
    });

    it('falls back to the routerLink when the navLink is not set', async () => {
        const button = await renderAt('/probe', 'routerLink="probe" [navLink]="undefined"');

        expect(button.classList).toContain(activeClassName);
    });

    it('uses the URL of RouterLink, including its query params', async () => {
        const button = await renderAt(
            '/probe?tab=a',
            `routerLink="probe" [queryParams]="{ tab: 'a' }" [routerLinkActiveOptions]="{ exact: true }"`
        );

        expect(button.classList).toContain(activeClassName);
    });

    it('parses a routerLink without RouterLink as absolute URL', async () => {
        const button = await renderNestedAt('/admin/users', 'routerLink="admin/users"', { withRouterLink: false });

        expect(button.classList).toContain(activeClassName);
    });

    it('updates the active state when the bound routerLink changes', async () => {
        const button = await renderAt('/probe', '[routerLink]="link()"');
        expect(button.classList).not.toContain(activeClassName);

        setLink('probe');
        expect(button.classList).toContain(activeClassName);

        setLink('other');
        expect(button.classList).not.toContain(activeClassName);
    });

    it('is active when the navLink attribute matches the current route', async () => {
        const button = await renderAt('/probe', 'navLink="probe"');

        expect(button.classList).toContain(activeClassName);
    });

    it('is active when both routerLink and navLink are set', async () => {
        const button = await renderAt('/probe', 'routerLink="probe" navLink="probe"');

        expect(button.classList).toContain(activeClassName);
    });

    it('respects routerLinkActiveOptions', async () => {
        const button = await renderAt(
            '/probe?x=1',
            `routerLink="probe" [routerLinkActiveOptions]="{ paths: 'exact', queryParams: 'exact', fragment: 'ignored', matrixParams: 'ignored' }"`
        );

        expect(button.classList).not.toContain(activeClassName);
    });

    it('respects navLinkActiveOptions', async () => {
        const button = await renderAt(
            '/probe?x=1',
            `navLink="probe" [navLinkActiveOptions]="{ paths: 'exact', queryParams: 'exact', fragment: 'ignored', matrixParams: 'ignored' }"`
        );

        expect(button.classList).not.toContain(activeClassName);
    });

    it.each([
        ['/probe', true],
        ['/probe?x=1', false],
    ])('supports RouterLinkActive-style { exact: true } options on %s', async (url, active) => {
        const button = await renderAt(url, `routerLink="probe" [routerLinkActiveOptions]="{ exact: true }"`);

        expect(button.classList.contains(activeClassName)).toBe(active);
    });

    it('fills missing options with subset matching', async () => {
        const button = await renderAt(
            '/probe?x=1',
            `routerLink="probe" [routerLinkActiveOptions]="{ paths: 'exact' }"`
        );

        expect(button.classList).toContain(activeClassName);
    });

    it('interprets mixed active options like RouterLinkActive: match options win over exact', async () => {
        const button = await renderAt(
            '/probe?x=1',
            `routerLink="probe" [routerLinkActiveOptions]="{ exact: true, paths: 'subset' }"`
        );

        expect(button.classList).toContain(activeClassName);
    });

    it('ignores undefined values in the active options', async () => {
        const button = await renderAt(
            '/probe?x=1',
            `routerLink="probe" [routerLinkActiveOptions]="{ paths: 'exact', queryParams: undefined }"`
        );

        expect(button.classList).toContain(activeClassName);
    });

    it('ignores null values in the active options', async () => {
        const button = await renderAt(
            '/probe?x=1',
            `routerLink="probe" [routerLinkActiveOptions]="{ paths: 'exact', queryParams: null }"`
        );

        expect(button.classList).toContain(activeClassName);
    });

    it.each([
        [`[navLink]="link() ? ['/', link()] : [{ outlets: { primary: 'x' } }, 'y']"`, true],
        [`[routerLink]="link() ? ['/', link()] : [{ outlets: { primary: 'x' } }, 'y']"`, true],
        [`[routerLink]="link() ? ['/', link()] : [{ outlets: { primary: 'x' } }, 'y']"`, false],
    ])(
        'treats an unresolvable link as no link and keeps updating: %s (RouterLink imported: %s)',
        async (attributes, withRouterLink) => {
            const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
            const button = await renderAt('/probe', attributes, { withRouterLink });
            expect(button.classList).not.toContain(activeClassName);
            expect(warn).toHaveBeenCalledWith(expect.stringContaining('cannot be resolved'), expect.anything());
            warn.mockRestore();

            setLink('probe');
            expect(button.classList).toContain(activeClassName);
        }
    );

    it('warns only once about the same unresolvable link', async () => {
        const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
        await renderAt('/probe', 'navLink="/search?q=%"');
        await TestBed.inject(Router).navigateByUrl('/other');
        fixture.detectChanges();
        await TestBed.inject(Router).navigateByUrl('/probe');
        fixture.detectChanges();

        expect(warn).toHaveBeenCalledTimes(1);
        warn.mockRestore();
    });

    it('treats a malformed navLink as no link instead of falling back to the root', async () => {
        const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
        const button = await renderAt('/probe', 'navLink="/search?q=%"');

        expect(button.classList).not.toContain(activeClassName);
        expect(warn).toHaveBeenCalled();
        warn.mockRestore();
    });

    it('refreshes the screen reader text on a navigation that keeps the item active', async () => {
        const button = await renderAt('/probe', 'routerLink="probe"');
        const screenReaderText = button.querySelector('.sr-only') as HTMLSpanElement;
        expect(screenReaderText.innerText).toBe('Practices.Labels_Navigation_ActiveMenuItem');

        const translate = TestBed.inject(TranslateService);
        translate.setTranslation('en', { Practices: { Labels_Navigation_ActiveMenuItem: 'active' } });
        await firstValueFrom(translate.use('en'));
        await TestBed.inject(Router).navigateByUrl('/probe?x=1');
        fixture.detectChanges();

        expect(button.classList).toContain(activeClassName);
        expect(screenReaderText.innerText).toBe('active');
    });

    it('applies a changed withAnimation without navigation', async () => {
        const sortedClasses = (element: HTMLElement) => [...element.classList].sort();
        const withoutAnimation = sortedClasses(await renderAt('/probe', 'routerLink="probe" [withAnimation]="false"'));

        TestBed.resetTestingModule();
        const button = await renderAt('/probe', `routerLink="probe" [withAnimation]="link() !== 'off'"`);
        expect(sortedClasses(button)).not.toEqual(withoutAnimation);

        setLink('off');
        expect(sortedClasses(button)).toEqual(withoutAnimation);
    });

    it('prefers navLinkActiveOptions and falls back to routerLinkActiveOptions', async () => {
        const exact = await renderAt(
            '/probe?x=1',
            `routerLink="probe" [routerLinkActiveOptions]="{ exact: true }" [navLinkActiveOptions]="undefined"`
        );
        expect(exact.classList).not.toContain(activeClassName);

        TestBed.resetTestingModule();
        const subset = await renderAt(
            '/probe?x=1',
            `routerLink="probe" [routerLinkActiveOptions]="{ exact: true }" [navLinkActiveOptions]="{ exact: false }"`
        );
        expect(subset.classList).toContain(activeClassName);
    });

    if (directive === PuibeHeaderMainMenuItemDirective) {
        it.each(['isSmall', 'isIcon'])('applies a changed %s without navigation', async (input) => {
            const sortedClasses = (element: HTMLElement) => [...element.classList].sort();
            const expected = sortedClasses(await renderAt('/other', `routerLink="probe" [${input}]="true"`));

            TestBed.resetTestingModule();
            const button = await renderAt('/other', `routerLink="probe" [${input}]="link() === 'on'"`);
            expect(sortedClasses(button)).not.toEqual(expected);

            setLink('on');
            expect(sortedClasses(button)).toEqual(expected);
        });

        it('updates the height of the list item when isIcon or isSmall changes', async () => {
            const button = await renderAt(
                '/other',
                `routerLink="probe" [isIcon]="link() !== 'text'" [isSmall]="link() === 'small'"`
            );
            await new Promise((resolve) => setTimeout(resolve));
            const listItem = button.parentElement as HTMLLIElement;
            expect(listItem.tagName).toBe('LI');
            expect(listItem.classList).toContain('h-8');

            setLink('small');
            expect(listItem.classList).toContain('h-6');
            expect(listItem.classList).not.toContain('h-8');

            setLink('text');
            expect(listItem.classList).not.toContain('h-6');
            expect(listItem.classList).not.toContain('h-8');
            expect(listItem.classList).toContain('inline-block');
        });
    }

    if (directive === PuibeFooterMenuItemDirective) {
        it('styles a button with a routerLink as link', async () => {
            const button = await renderAt('/other', 'routerLink="probe"');

            expect(button.classList).toContain('hover:text-black');
        });

        it.each(['/probe', '/other'])('shows no underline on %s without animation', async (url) => {
            const button = await renderAt(url, 'routerLink="probe" [withAnimation]="false"');

            expect(button.classList).toContain('hover:text-black');
            expect(button.classList).not.toContain('after:border-b-2');
        });

        it('shows the active underline on an item without link that is marked active', async () => {
            const button = await renderAt('/other', '[isActive]="true"');

            expect(button.classList).toContain(activeClassName);
            expect(button.classList).toContain('after:border-b-2');
        });

        it('styles a button as link once its link is set', async () => {
            const button = await renderAt('/other', '[navLink]="link()"');
            expect(button.classList).not.toContain('hover:text-black');

            setLink('probe');
            expect(button.classList).toContain('hover:text-black');
        });
    }
});

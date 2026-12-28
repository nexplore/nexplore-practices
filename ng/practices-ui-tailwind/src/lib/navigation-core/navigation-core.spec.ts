import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { describe, expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { NavigationCore } from './navigation-core';

setupZonelessTestEnv();

@Component({ changeDetection: ChangeDetectionStrategy.OnPush, template: '' })
class Page {}

describe('NavigationCore', () => {
    it('follows successful navigations without marking a rejected destination active', async () => {
        TestBed.configureTestingModule({
            providers: [
                provideRouter([
                    { path: 'inbox', component: Page },
                    { path: 'sent', component: Page },
                    { path: 'redirect', redirectTo: 'sent' },
                    { path: 'blocked', component: Page, canActivate: [() => false] },
                ]),
            ],
        });
        const router = TestBed.inject(Router);
        await router.navigateByUrl('/inbox?filter=new#first');
        const nav = NavigationCore.fromRouter(router);
        const [inbox, sent, blocked] = nav.nodes();
        expect(nav.active(inbox)).toBe(true);
        await router.navigateByUrl('/redirect');
        expect(nav.active(inbox)).toBe(false);
        expect(nav.active(sent)).toBe(true);
        nav.select(blocked);
        expect(await router.navigateByUrl('/blocked')).toBe(false);
        expect(nav.active(sent)).toBe(true);
        await router.navigateByUrl('/inbox');
        expect(nav.url()).toBe('/inbox');
    });

    it('keeps selection local when there is no router', () => {
        const node = { id: 'messages', label: 'Messages' };
        const nav = new NavigationCore([node]);
        nav.select(node);
        expect(nav.active(node)).toBe(true);
    });
});

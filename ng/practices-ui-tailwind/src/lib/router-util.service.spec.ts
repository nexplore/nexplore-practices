import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { RouterUtilService } from './router-util.service';

setupZonelessTestEnv();

@Component({ template: '' })
class DetailsPage {}

it('matches active lazy routes with parameters without rewriting the router configuration', async () => {
    TestBed.configureTestingModule({
        providers: [provideRouter([{ path: 'orders', loadChildren: () => [{ path: ':id', component: DetailsPage }] }])],
    });
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/orders/42');
    const matches = TestBed.inject(RouterUtilService).getRoutesForUrl(router.url);
    expect(matches.map((route) => route.pathFromRoot)).toEqual(['/orders', '/orders/42']);
    expect(router.config[0].children).toBeUndefined();
});

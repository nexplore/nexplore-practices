import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { expect, it, jest } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { GuideCollections } from './guide-collections';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

it('keeps the current page distinct from collection selection and lets users collapse its links', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(GuideCollections);
    const page = { route: '/table', name: 'Table', description: 'Rows', group: 'Data' };
    fixture.componentRef.setInput('sections', [{ category: 'Data', icon: 'table', items: [page] }]);
    fixture.componentRef.setInput('selected', 'Data');
    fixture.componentRef.setInput('layout', 'desktop');
    fixture.componentRef.setInput('example', page);
    fixture.componentRef.setInput('expanded', 'Data');
    const select = jest.fn();
    fixture.componentInstance.selectedChange.subscribe(select);
    await fixture.whenStable();

    const nav = fixture.nativeElement as HTMLElement;
    const category = nav.querySelector<HTMLButtonElement>('.branch-heading button');
    const toggle = nav.querySelector<HTMLButtonElement>('button[aria-label="Data pages"]');
    if (!category || !toggle) throw new Error('Expected separate controls to select Data and expand its pages');
    expect(category.getAttribute('aria-pressed')).toBe('false');
    expect(nav.querySelector('a[aria-current="page"]')?.textContent?.trim()).toBe('Table');
    toggle.click();
    await fixture.whenStable();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(nav.querySelector('a')).toBeNull();
    expect(select).not.toHaveBeenCalled();
    category.click();
    expect(select).toHaveBeenCalledWith('Data');
    fixture.componentRef.setInput('example', undefined);
    await fixture.whenStable();
    expect(category.getAttribute('aria-pressed')).toBe('true');

    fixture.componentRef.setInput('layout', 'top');
    await fixture.whenStable();
    expect(nav.querySelector('.branch')).toBeNull();
    expect(nav.querySelector('pui-toolbar')?.textContent).toContain('Data');
});

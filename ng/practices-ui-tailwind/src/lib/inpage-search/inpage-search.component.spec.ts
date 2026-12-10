import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { describe, expect, it } from '@jest/globals';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { disabled, form, FormField } from '@angular/forms/signals';
import { provideTranslateService } from '@ngx-translate/core';
import { PuiInpageSearchComponent } from './inpage-search.component';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

@Component({
    imports: [PuiInpageSearchComponent, FormField],
    template: `
        <pui-inpage-search id="bound" [(value)]="term" />
        <pui-inpage-search id="field" [formField]="searchForm.term" />
    `,
})
class HostComponent {
    readonly term = signal('pizza');
    readonly locked = signal(false);
    readonly model = signal({ term: 'raclette' });
    readonly searchForm = form(this.model, (path) => {
        disabled(path.term, () => this.locked());
    });
}

async function settle(fixture: ComponentFixture<unknown>) {
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
}

function input(fixture: ComponentFixture<HostComponent>, id: string) {
    return (fixture.nativeElement as HTMLElement).querySelector(`#${id} input`) as HTMLInputElement;
}

async function render() {
    TestBed.configureTestingModule({ providers: [provideTranslateService()] });
    const fixture = TestBed.createComponent(HostComponent);
    await settle(fixture);
    return fixture;
}

describe('PuiInpageSearchComponent', () => {
    it('shows the bound search term and writes back what the user types', async () => {
        const fixture = await render();
        expect(input(fixture, 'bound').value).toBe('pizza');

        fixture.componentInstance.term.set('pasta');
        await settle(fixture);
        expect(input(fixture, 'bound').value).toBe('pasta');

        input(fixture, 'bound').value = 'pas';
        input(fixture, 'bound').dispatchEvent(new Event('input'));
        expect(fixture.componentInstance.term()).toBe('pas');
    });

    it('works as a Signal Forms control', async () => {
        const fixture = await render();
        const host = fixture.componentInstance;
        expect(input(fixture, 'field').value).toBe('raclette');

        host.searchForm.term().value.set('fondue');
        await settle(fixture);
        expect(input(fixture, 'field').value).toBe('fondue');

        input(fixture, 'field').value = 'rosti';
        input(fixture, 'field').dispatchEvent(new Event('input'));
        expect(host.model().term).toBe('rosti');

        input(fixture, 'field').dispatchEvent(new Event('blur'));
        expect(host.searchForm.term().touched()).toBe(true);

        host.locked.set(true);
        await settle(fixture);
        expect(input(fixture, 'field').disabled).toBe(true);
    });
});

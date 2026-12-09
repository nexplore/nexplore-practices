import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { describe, expect, it } from '@jest/globals';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { provideTranslateService } from '@ngx-translate/core';
import { PuiInpageSearchComponent } from './inpage-search.component';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

@Component({
    imports: [PuiInpageSearchComponent, ReactiveFormsModule],
    template: `
        <pui-inpage-search id="bound" [searchTerm]="term()" (searchTermChange)="emitted.push($event)" />
        <pui-inpage-search id="control" [formControl]="control" />
    `,
})
class HostComponent {
    readonly term = signal<string | undefined>('pizza');
    readonly control = new FormControl<string | null>('raclette');
    readonly emitted: (string | undefined)[] = [];
}

async function settle(fixture: ComponentFixture<unknown>) {
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
}

function input(fixture: ComponentFixture<HostComponent>, id: string) {
    return (fixture.nativeElement as HTMLElement).querySelector(`#${id} input`) as HTMLInputElement;
}

describe('PuiInpageSearchComponent', () => {
    it('shows the bound search term and emits what the user types', async () => {
        TestBed.configureTestingModule({ providers: [provideTranslateService()] });
        const fixture = TestBed.createComponent(HostComponent);
        await settle(fixture);
        expect(input(fixture, 'bound').value).toBe('pizza');

        fixture.componentInstance.term.set('pasta');
        await settle(fixture);
        expect(input(fixture, 'bound').value).toBe('pasta');
        expect(fixture.componentInstance.emitted).toEqual([]);

        input(fixture, 'bound').value = 'pas';
        input(fixture, 'bound').dispatchEvent(new Event('input'));
        expect(fixture.componentInstance.emitted).toEqual(['pas']);
    });

    it('works with a form control', async () => {
        TestBed.configureTestingModule({ providers: [provideTranslateService()] });
        const fixture = TestBed.createComponent(HostComponent);
        await settle(fixture);
        expect(input(fixture, 'control').value).toBe('raclette');

        fixture.componentInstance.control.setValue('fondue');
        await settle(fixture);
        expect(input(fixture, 'control').value).toBe('fondue');

        input(fixture, 'control').value = 'rosti';
        input(fixture, 'control').dispatchEvent(new Event('input'));
        expect(fixture.componentInstance.control.value).toBe('rosti');
    });
});

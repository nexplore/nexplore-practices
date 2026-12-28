import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { PuiScrollSpyDirective, PuiTocComponent } from './toc';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

@Component({
    selector: 'pui-toc-fixture',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PuiScrollSpyDirective, PuiTocComponent],
    template: `<article puiScrollSpy #spy="puiScrollSpy">
            <h2 id="cost & time">{{ heading }}</h2>
        </article>
        <pui-toc [spy]="spy" />`,
})
class TocFixture {
    readonly heading = 'Estimate';
}

it('links to a heading on the current nested page and preserves the query', async () => {
    const original = location.href;
    try {
        history.replaceState(null, '', '/guide/topics?visit=1#intro');
        const fixture = TestBed.createComponent(TocFixture);
        await fixture.whenStable();
        const link: HTMLAnchorElement = fixture.nativeElement.querySelector('nav a');
        expect(link.textContent).toBe(fixture.componentInstance.heading);
        expect(link.pathname).toBe('/guide/topics');
        expect(link.search).toBe('?visit=1');
        expect(decodeURIComponent(link.hash)).toBe('#cost & time');
    } finally {
        history.replaceState(null, '', original);
    }
});

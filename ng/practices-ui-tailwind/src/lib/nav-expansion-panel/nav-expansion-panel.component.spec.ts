import { TestBed } from '@angular/core/testing';
import { expect, it } from '@jest/globals';
import { setupZonelessTestEnv } from 'jest-preset-angular/setup-env/zoneless';
import { PuiNavExpansionPanelComponent } from './nav-expansion-panel.component';

setupZonelessTestEnv({ errorOnUnknownElements: true, errorOnUnknownProperties: true });

it('uses native non-submitting buttons and activates a heading once per click', async () => {
    const fixture = TestBed.createComponent(PuiNavExpansionPanelComponent);
    fixture.componentRef.setInput('navigationHeadings', ['General', 'Details']);
    const actions: number[] = [];
    const changes: number[] = [];
    fixture.componentInstance.headingClicked.subscribe((index) => actions.push(index));
    fixture.componentInstance.activeIndexChanged.subscribe((index) => changes.push(index));
    await fixture.whenStable();
    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('nav button');
    expect(buttons).toHaveLength(2);
    expect(buttons[1].type).toBe('button');
    buttons[1].click();
    buttons[1].click();
    await fixture.whenStable();
    expect(actions).toEqual([1, 1]);
    expect(changes).toEqual([1]);
    expect(buttons[1].getAttribute('aria-current')).toBe('location');
    fixture.componentInstance.clearActive();
    await fixture.whenStable();
    expect(buttons[1].hasAttribute('aria-current')).toBe(false);
});
